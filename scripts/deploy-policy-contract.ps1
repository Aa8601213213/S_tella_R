<#
.SYNOPSIS
  Builds, validates (<= 128 KB), and deploys `contracts/tella-policy` to
  Stellar Mainnet or Testnet on Windows, updating `.deployments/<network>.json`
  with the verified contract ID, WASM hash, admin address, and deploy tx hash.

.USAGE
  pwsh scripts/deploy-policy-contract.ps1 -Network mainnet -SourceAccount <funded-mainnet-alias> -AdminAddress <multisig-admin-G-addr>
  pwsh scripts/deploy-policy-contract.ps1 -Network testnet -SourceAccount tella-testnet-deployer
#>
param(
  [ValidateSet("testnet", "mainnet")]
  [string]$Network = "mainnet",
  [Parameter(Mandatory = $true)]
  [string]$SourceAccount,
  [string]$AdminAddress = "",
  [string]$RpcUrl = ""
)

$ErrorActionPreference = "Stop"

if ($Network -eq "mainnet") {
  $cliNet = "mainnet"
  $manifestPath = ".deployments/mainnet.json"
  $usdcSac = "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75"
  $netLabel = "PUBLIC"
  $passphrase = "Public Global Stellar Network ; September 2015"
  if (-not $RpcUrl) {
    $RpcUrl = if ($env:STELLAR_MAINNET_RPC_URL) { $env:STELLAR_MAINNET_RPC_URL } else { "https://mainnet.sorobanrpc.com" }
  }
  if (-not $AdminAddress) {
    throw "Mainnet deploys MUST specify -AdminAddress (use a hardware wallet or multisig account, not a hot CLI key)."
  }
} else {
  $cliNet = "testnet"
  $manifestPath = ".deployments/testnet.json"
  $usdcSac = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"
  $netLabel = "TESTNET"
  $passphrase = "Test SDF Network ; September 2015"
  if (-not $RpcUrl) {
    $RpcUrl = if ($env:STELLAR_TESTNET_RPC_URL) { $env:STELLAR_TESTNET_RPC_URL } else { "https://soroban-testnet.stellar.org" }
  }
  if (-not $AdminAddress) {
    $AdminAddress = (stellar keys address $SourceAccount).Trim()
  }
}

Write-Host "==> 1. Running Rust unit & proptest checks..."
cargo test --workspace --lib --locked
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n==> 2. Building optimized wasm32v1-none artifact..."
stellar contract build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$wasm = "target/wasm32v1-none/release/tella_policy.wasm"
$size = (Get-Item $wasm).Length
$wasmHash = (Get-FileHash $wasm -Algorithm SHA256).Hash.ToLower()
Write-Host ("Compiled ${wasm}: $size bytes ({0:N2} KB / 128 KB limit) | sha256=$wasmHash" -f ($size / 1024))
if ($size -gt 131072) {
  throw "WASM exceeds 128 KB Stellar limit ($size bytes)"
}

Write-Host "`n==> 3. Deploying tella-policy to Stellar $cliNet via $RpcUrl (admin=$AdminAddress, token=$usdcSac)..."
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$out = & stellar contract deploy `
  --wasm $wasm `
  --source-account $SourceAccount `
  --rpc-url $RpcUrl `
  --network-passphrase $passphrase `
  -- `
  --admin $AdminAddress `
  --token $usdcSac 2>&1
$deployExit = $LASTEXITCODE
$ErrorActionPreference = $prevEap

$out | ForEach-Object { Write-Host $_ }
if ($deployExit -ne 0) { exit $deployExit }

$lines = $out | ForEach-Object { "$_" }
$contractId = ($lines | Where-Object { $_ -match "^C[A-Z2-7]{55}$" } | Select-Object -Last 1).Trim()
$txMatches = $lines | Select-String -Pattern "Signing transaction:\s*([0-9a-f]{64})"
$deployTxHash = if ($txMatches.Count -gt 0) { $txMatches[-1].Matches[0].Groups[1].Value } else { $null }

if (-not $contractId) {
  throw "Could not parse deployed Contract ID from stellar CLI output."
}

$manifest = [ordered]@{
  network      = $netLabel
  protocol     = 27
  contractName = "tella-policy"
  contractId   = $contractId
  usdcSacId    = $usdcSac
  wasmHash     = $wasmHash
  admin        = $AdminAddress
  status       = "deployed"
  deployedAt   = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  deployTxHash = $deployTxHash
  smokeTxHash  = $null
}

$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8
Write-Host "`n==> Updated $manifestPath with contractId=$contractId"

Write-Host "`n==> 4. Verifying live on-chain via Stellar RPC..."
if ($Network -eq "mainnet") { $env:STELLAR_MAINNET_RPC_URL = $RpcUrl }
npx tsx scripts/verify-deployments.ts --live
