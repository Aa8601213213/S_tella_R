<#
.SYNOPSIS
  Creates Drips Wave complexity labels and seeds 15 contributor-ready issues
  on tella-cash/S_tella_R using the GitHub CLI (`gh`).

.USAGE
  pwsh scripts/seed-drips-issues.ps1 -Repo "tella-cash/S_tella_R"
  pwsh scripts/seed-drips-issues.ps1 -Repo "tella-cash/S_tella_R" -DryRun
#>
param(
  [string]$Repo = "tella-cash/S_tella_R",
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

$labels = @(
  @{ name = "drips-wave";     color = "5319E7"; description = "Eligible for the Stellar Drips Wave contributor sprint" },
  @{ name = "Trivial (100)";  color = "0E8A16"; description = "Drips Wave Trivial tier (100 points)" },
  @{ name = "Medium (150)";   color = "FBCA04"; description = "Drips Wave Medium tier (150 points)" },
  @{ name = "High (200)";     color = "D93F0B"; description = "Drips Wave High tier (200 points)" },
  @{ name = "smart-contract"; color = "1D76DB"; description = "Rust / Stellar Smart Contracts (soroban-sdk v27)" }
)

foreach ($lbl in $labels) {
  if ($DryRun) {
    Write-Host "[DRY RUN] gh label create '$($lbl.name)' --repo $Repo"
  } else {
    gh label create $lbl.name --repo $Repo --color $lbl.color --description $lbl.description --force
  }
}

$issues = @(
  @{
    title  = "[Wave] Add GET /api/health/stellar endpoint for RPC health and policy contract status"
    labels = @("drips-wave", "good first issue", "Trivial (100)")
    body   = @'
### Summary
Add a read-only `GET /api/health/stellar` route returning active `STELLAR_NETWORK`, `getRpcHealth()` ledger info, and loaded `getPolicyContractId()` status from `.deployments/`.

### Target Files
- `app/api/health/stellar/route.ts` (new)
- `lib/wallet/rpc.ts`
- `lib/wallet/policy-contract.ts`

### Acceptance Criteria
- [ ] Returns HTTP 200 JSON with `{ network, rpc, policyContractId, status }` (degrades cleanly with HTTP 503 if RPC is unreachable)
- [ ] Never leaks secrets or env keys
- [ ] Unit test added and passing (`pnpm test`)
- [ ] `npx tsc --noEmit`, `pnpm lint`, `pnpm build` green
'@
  },
  @{
    title  = "[Wave] Add edge-case tests for usdcToStroops and classifyBalances"
    labels = @("drips-wave", "good first issue", "Trivial (100)")
    body   = @'
### Summary
Expand `lib/wallet/policy-contract.test.ts` and `lib/wallet/balances.test.ts` with whitespace, large-value (`> Number.MAX_SAFE_INTEGER` stroops), zero-value, and multi-trustline edge cases.

### Target Files
- `lib/wallet/policy-contract.test.ts`
- `lib/wallet/balances.test.ts`

### Acceptance Criteria
- [ ] At least 10 new assertions covering large `bigint` precision and spoofed USDC issuers
- [ ] `pnpm test` passes with zero errors
'@
  },
  @{
    title  = "[Wave] Display active Stellar network and policy contract link in /admin dashboard"
    labels = @("drips-wave", "good first issue", "Trivial (100)")
    body   = @'
### Summary
Surface the active `STELLAR_NETWORK`, loaded `tella-policy` contract ID (if deployed), and StellarExpert contract link inside `/admin`.

### Target Files
- `app/api/admin/stats/route.ts`
- `app/admin/dashboard.tsx`

### Acceptance Criteria
- [ ] Shows explicit `Testnet MVP` / `Mainnet` badge and `pending_deploy` state when `contractId` is empty
- [ ] `npx tsc --noEmit`, `pnpm lint`, `pnpm build` green
'@
  },
  @{
    title  = "[Wave] Add scripts/verify-deployments.ts to validate .deployments/*.json against Stellar RPC"
    labels = @("drips-wave", "good first issue", "Trivial (100)")
    body   = @'
### Summary
Create a CLI check script (`tsx scripts/verify-deployments.ts`) that validates `.deployments/testnet.json` and `.deployments/mainnet.json` schema, StrKey format (`C...`), and optionally queries Stellar RPC `getLedgerEntries` to confirm deployed contracts are live on-chain.

### Target Files
- `scripts/verify-deployments.ts` (new)
- `.deployments/testnet.json`
- `.deployments/mainnet.json`

### Acceptance Criteria
- [ ] Fails with non-zero exit code on malformed StrKeys or missing fields
- [ ] Passes cleanly when `status` is `pending_deploy` and `contractId` is `""`
- [ ] Documented in `README.md`
'@
  },
  @{
    title  = "[Wave] Extend local-fallback intent decoder for hold cancellation and spend-limit queries"
    labels = @("drips-wave", "good first issue", "Trivial (100)")
    body   = @'
### Summary
Expand `lib/sendam-ai/local-fallback.ts` so contributors testing locally without `SENDAM_AI_BASE_URL` can also trigger help/cancel/send-history variations cleanly without altering strict `SEND` safety rules.

### Target Files
- `lib/sendam-ai/local-fallback.ts`
- `lib/sendam-ai/local-fallback.test.ts`

### Acceptance Criteria
- [ ] Conservative on `SEND` (never guesses prose recipients)
- [ ] Unit tests added in `lib/sendam-ai/local-fallback.test.ts`
- [ ] `pnpm test` green
'@
  },
  @{
    title  = "test(contracts): add proptest conservation-of-funds invariants to tella-policy"
    labels = @("drips-wave", "smart-contract", "Medium (150)")
    body   = @'
### Summary
Add `proptest` dev-dependency to `contracts/tella-policy` verifying across randomized transfer amounts, timestamps, and cap combinations that `owner + recipient + contract` USDC balance is strictly conserved and daily limits can never be bypassed.

### Target Files
- `contracts/tella-policy/Cargo.toml`
- `contracts/tella-policy/src/test.rs`

### Acceptance Criteria
- [ ] At least 3 `proptest!` invariant tests pass under `cargo test --workspace`
- [ ] Contract WASM remains <= 128 KB (`stellar contract build`)
'@
  },
  @{
    title  = "feat(contracts): add admin emergency pause and SEP-49 gated WASM upgrade to tella-policy"
    labels = @("drips-wave", "smart-contract", "Medium (150)")
    body   = @'
### Summary
Add `pause()` / `unpause()` emergency circuit breaker and `upgrade(new_wasm_hash: BytesN<32>)` (calling `env.deployer().update_current_contract_wasm`) gated strictly by storage-loaded `Admin` `require_auth()`, emitting `#[contractevent]` structs.

### Target Files
- `contracts/tella-policy/src/lib.rs`
- `contracts/tella-policy/src/test.rs`

### Acceptance Criteria
- [ ] Storage-loaded `Admin` verified with `require_auth()` + `env.auths()` test assertions
- [ ] Emergency pause blocks `send_or_hold` while still allowing `cancel_hold` refunds
- [ ] `cargo test --workspace` and `wasm32v1-none` <= 128 KB build green
'@
  },
  @{
    title  = "ci(security): add CoinFabrik Scout static analysis job to GitHub Actions"
    labels = @("drips-wave", "smart-contract", "Medium (150)")
    body   = @'
### Summary
Add a `scout` job to `.github/workflows/ci.yml` that runs CoinFabrik `cargo scout-audit` against `contracts/tella-policy` and fails on critical/high findings.

### Target Files
- `.github/workflows/ci.yml`

### Acceptance Criteria
- [ ] Workflow runs on PRs touching `contracts/**`
- [ ] Zero critical/high Scout findings on `contracts/tella-policy`
'@
  },
  @{
    title  = "feat(sends): route confirmed transfers through tella-policy contract when deployed"
    labels = @("drips-wave", "enhancement", "Medium (150)")
    body   = @'
### Summary
Update `lib/sends/execute.ts` so that when `getPolicyContractId()` returns a deployed `C...` contract ID, `performTransfer` executes via `invokePolicySendOrHold()` over Stellar RPC and records returned on-chain `hold_id` / `txHash`.

### Target Files
- `lib/sends/execute.ts`
- `lib/wallet/policy-contract.ts`
- `lib/sends/execute.test.ts`

### Acceptance Criteria
- [ ] Cleanly falls back to classic payment when `getPolicyContractId()` is `null`
- [ ] Preserves `isAmbiguousFailure` definite vs ambiguous classification
- [ ] Unit tests cover both contract-enabled and classic modes
'@
  },
  @{
    title  = "feat(worker): add Stellar RPC getEvents listener for tella-policy contract events"
    labels = @("drips-wave", "enhancement", "Medium (150)")
    body   = @'
### Summary
Add a Stellar RPC `getEvents` polling mode in `workers/stellar-stream-worker.ts` (scoped to `getPolicyContractId()`) for `SendExecuted`, `SendHeld`, `HoldReleased`, and `AccountFrozenEvent`, eliminating reliance on Horizon's global firehose once `tella-policy` is deployed.

### Target Files
- `workers/stellar-stream-worker.ts`
- `lib/wallet/rpc.ts`

### Acceptance Criteria
- [ ] Respects `getHealth().oldestLedger` retention window on cursor resume
- [ ] Deduplicates by event ID / ledger sequence
- [ ] `npx tsc --noEmit` and `pnpm test` green
'@
  },
  @{
    title  = "feat(security): mirror account freeze and unfreeze to tella-policy on-chain"
    labels = @("drips-wave", "enhancement", "Medium (150)")
    body   = @'
### Summary
When a user triggers `/panic` or chat `freeze` (or completes `/security/unfreeze`), invoke `tella-policy.freeze()` / `unfreeze()` via Stellar RPC whenever a policy contract is deployed, so pending on-chain holds are blocked even at the ledger layer.

### Target Files
- `lib/users/freeze.ts`
- `lib/wallet/policy-contract.ts`

### Acceptance Criteria
- [ ] Off-chain Postgres freeze always completes even if RPC is degraded (logs structured alert for reconciliation)
- [ ] Unit tests verify freeze/unfreeze call arguments
'@
  },
  @{
    title  = "feat(wallet): implement Stellar sponsored reserves for Mainnet account provisioning"
    labels = @("drips-wave", "enhancement", "High (200)")
    body   = @'
### Summary
Implement the mainnet branch of `lib/wallet/stellar.ts` (`fundAccountIfNeeded`) using Stellar's native `Operation.beginSponsoringFutureReserves` + `createAccount` + `changeTrust(USDC)` + `endSponsoringFutureReserves` atomic transaction funded by a dedicated sponsor keypair so new mainnet users need zero pre-existing XLM.

### Target Files
- `lib/wallet/stellar.ts`
- `lib/wallet/provision.ts`
- `.env.example`

### Acceptance Criteria
- [ ] Atomic sponsored account creation + USDC trustline in one transaction envelope
- [ ] Fails closed if `STELLAR_SPONSOR_SECRET_KEY` is unset on `PUBLIC`
- [ ] Unit tests verify XDR operation structure and both sponsor + user signatures
'@
  },
  @{
    title  = "feat(smart-accounts): integrate smart-account-kit (CAP-51 passkeys) + OpenZeppelin Relayer"
    labels = @("drips-wave", "smart-contract", "High (200)")
    body   = @'
### Summary
Add a non-custodial wallet option using `@stellar/smart-account-kit` (OpenZeppelin context rules + `secp256r1` passkeys) and OpenZeppelin Relayer (`@openzeppelin/relayer-plugin-channels`) for gasless USDC SAC transfers — turning the WebAuthn confirm page into true on-chain signing with zero server-held private keys.

### Target Files
- `lib/wallet/smart-account.ts` (new)
- `app/confirm/[token]/confirm-client.tsx`
- `ARCHITECTURE.md`

### Acceptance Criteria
- [ ] Browser WebAuthn passkey signs a real Soroban authorization payload (not just a Web2 DB flag)
- [ ] Transactions submit via OpenZeppelin Relayer (never deprecated Launchtube)
- [ ] Documented in `SECURITY.md` and `ARCHITECTURE.md`
'@
  },
  @{
    title  = "feat(anchors): integrate SEP-10 + SEP-24 anchor off-ramp adapter for local fiat cashouts"
    labels = @("drips-wave", "enhancement", "High (200)")
    body   = @'
### Summary
Build a standards-compliant SEP-10 web authentication + SEP-24 interactive withdrawal adapter so users can convert Stellar USDC to NGN/local bank accounts via live Stellar anchors (never hardcoded/mocked rates).

### Target Files
- `lib/anchors/sep10.ts` (new)
- `lib/anchors/sep24.ts` (new)
- `lib/anchors/sep10.test.ts` (new)

### Acceptance Criteria
- [ ] Discovers `WEB_AUTH_ENDPOINT` and `TRANSFER_SERVER_SEP0024` dynamically from anchor `stellar.toml` (SEP-1)
- [ ] Verifies SEP-10 challenge transaction network passphrase, manageData domain, and server signature before signing
- [ ] Unit tests pass with mocked HTTP responses; zero hardcoded FX rates
'@
  },
  @{
    title  = "test(contracts): add committed test_snapshots and Stellar fork rehearsal tests for tella-policy"
    labels = @("drips-wave", "smart-contract", "High (200)")
    body   = @'
### Summary
Commit deterministic `test_snapshots/` generated by `cargo test` for `contracts/tella-policy` and add an `#[ignore]` fork rehearsal test (`Env::from_ledger_snapshot_file`) against a live Testnet USDC SAC snapshot (`stellar snapshot create`).

### Target Files
- `contracts/tella-policy/src/test.rs`
- `contracts/tella-policy/test_snapshots/`

### Acceptance Criteria
- [ ] `test_snapshots/` committed cleanly so future PR diffs expose state/event regressions
- [ ] Fork rehearsal documented in `ARCHITECTURE.md`
- [ ] `cargo test --workspace` green
'@
  }
)

foreach ($issue in $issues) {
  $labelArg = ($issue.labels -join ",")
  if ($DryRun) {
    Write-Host "[DRY RUN] gh issue create --repo $Repo --title '$($issue.title)' --label '$labelArg'"
  } else {
    gh issue create --repo $Repo --title $issue.title --label $labelArg --body $issue.body
  }
}

Write-Host "Done! Seeded $($issues.Count) Drips Wave issues on $Repo."
