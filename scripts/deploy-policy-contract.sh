#!/usr/bin/env bash
set -euo pipefail

# Build and deploy `contracts/tella-policy` to Stellar Testnet or Mainnet
# using Stellar CLI v27+ and record the deployed contract ID in .deployments/.
#
# Usage:
#   ./scripts/deploy-policy-contract.sh testnet <source-account-alias> [admin-address]
#   ./scripts/deploy-policy-contract.sh mainnet <source-account-alias> [admin-address]

NETWORK="${1:-testnet}"
SOURCE_ACCOUNT="${2:-}"

if [ -z "$SOURCE_ACCOUNT" ]; then
  echo "Usage: $0 <testnet|mainnet> <stellar-cli-source-account> [admin-address]"
  exit 1
fi

ADMIN_ADDRESS="${3:-$(stellar keys address "$SOURCE_ACCOUNT")}"

if [ "$NETWORK" = "mainnet" ] || [ "$NETWORK" = "public" ]; then
  CLI_NET="mainnet"
  MANIFEST=".deployments/mainnet.json"
  USDC_SAC="CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75"
  NET_LABEL="PUBLIC"
else
  CLI_NET="testnet"
  MANIFEST=".deployments/testnet.json"
  USDC_SAC="CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"
  NET_LABEL="TESTNET"
fi

echo "==> Building tella-policy (wasm32v1-none)..."
stellar contract build

WASM="target/wasm32v1-none/release/tella_policy.wasm"
SIZE=$(wc -c < "$WASM")
echo "==> Compiled $WASM ($SIZE bytes)"
if [ "$SIZE" -gt 131072 ]; then
  echo "ERROR: WASM exceeds 128 KB Stellar limit"
  exit 1
fi

echo "==> Deploying to Stellar $CLI_NET with admin=$ADMIN_ADDRESS token=$USDC_SAC..."
CONTRACT_ID=$(stellar contract deploy \
  --wasm "$WASM" \
  --source-account "$SOURCE_ACCOUNT" \
  --network "$CLI_NET" \
  -- \
  --admin "$ADMIN_ADDRESS" \
  --token "$USDC_SAC")

NOW_ISO=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

cat > "$MANIFEST" <<EOF
{
  "network": "$NET_LABEL",
  "protocol": 27,
  "contractName": "tella-policy",
  "contractId": "$CONTRACT_ID",
  "usdcSacId": "$USDC_SAC",
  "status": "deployed",
  "deployedAt": "$NOW_ISO",
  "deployTxHash": null
}
EOF

echo "==> Deployed tella-policy to $CLI_NET: $CONTRACT_ID"
echo "==> Updated $MANIFEST"
