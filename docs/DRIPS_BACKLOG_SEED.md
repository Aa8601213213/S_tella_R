# Drips Wave Contributor Backlog Seed (15 Scoped Issues)

Run `scripts/seed-drips-issues.ps1` (after pushing this branch to `tella-cash/S_tella_R`) to create the complexity labels and open all 15 contributor-ready issues.

| # | Tier | Title | Target Files |
|---|------|-------|--------------|
| 1 | `Trivial (100)` | Add `GET /api/health/stellar` endpoint exposing active network, RPC health, and loaded policy contract manifest | `app/api/health/stellar/route.ts`, `lib/wallet/rpc.ts`, `lib/wallet/policy-contract.ts` |
| 2 | `Trivial (100)` | Add `proptest` property tests for `usdcToStroops` and `classifyBalances` edge cases | `lib/wallet/policy-contract.test.ts`, `lib/wallet/balances.test.ts` |
| 3 | `Trivial (100)` | Surface deployed `tella-policy` contract ID and StellarExpert link in `/admin` dashboard | `app/admin/dashboard.tsx`, `app/api/admin/stats/route.ts` |
| 4 | `Trivial (100)` | Add CLI verification script `scripts/verify-deployments.ts` checking `.deployments/*.json` StrKeys and live RPC presence | `scripts/verify-deployments.ts`, `.deployments/*.json` |
| 5 | `Trivial (100)` | Expand `lib/sendam-ai/local-fallback.ts` to support `cancel hold`, `my limits`, and `freeze status` commands offline | `lib/sendam-ai/local-fallback.ts`, `lib/sendam-ai/local-fallback.test.ts` |
| 6 | `Medium (150)` | Add `proptest` invariant suite to `contracts/tella-policy` verifying conservation of USDC across holds, releases, and cancellations | `contracts/tella-policy/Cargo.toml`, `contracts/tella-policy/src/test.rs` |
| 7 | `Medium (150)` | Add admin emergency-pause & SEP-49 contract upgrade (`upgrade(new_wasm_hash)`) with `admin.require_auth()` to `tella-policy` | `contracts/tella-policy/src/lib.rs`, `contracts/tella-policy/src/test.rs` |
| 8 | `Medium (150)` | Add CoinFabrik Scout (`cargo scout-audit`) static-analysis job to `.github/workflows/ci.yml` | `.github/workflows/ci.yml` |
| 9 | `Medium (150)` | Wire `/confirm/[token]` execution path (`lib/sends/execute.ts`) to invoke `invokePolicySendOrHold` when a policy contract is configured | `lib/sends/execute.ts`, `lib/wallet/policy-contract.ts`, `lib/sends/execute.test.ts` |
| 10 | `Medium (150)` | Replace global Horizon `/payments` SSE stream in `workers/stellar-stream-worker.ts` with Stellar RPC `getEvents` polling for `tella-policy` events | `workers/stellar-stream-worker.ts`, `lib/wallet/rpc.ts` |
| 11 | `Medium (150)` | Add on-chain panic-freeze sync so `/panic` and chat `freeze` invoke `tella-policy.freeze()` alongside the Postgres freeze | `lib/users/freeze.ts`, `lib/wallet/policy-contract.ts` |
| 12 | `High (200)` | Implement Stellar sponsored-reserves mainnet account provisioning (`beginSponsoringFutureReserves` / `endSponsoringFutureReserves`) | `lib/wallet/stellar.ts`, `lib/wallet/provision.ts` |
| 13 | `High (200)` | Integrate `smart-account-kit` (CAP-51 `secp256r1` passkeys) + OpenZeppelin Relayer for gasless non-custodial USDC SAC transfers | `lib/wallet/smart-account.ts`, `app/confirm/[token]/confirm-client.tsx` |
| 14 | `High (200)` | Integrate SEP-10 + SEP-24 interactive anchor off-ramp adapter for verified NGN / local-currency cashouts | `lib/anchors/sep10.ts`, `lib/anchors/sep24.ts` |
| 15 | `High (200)` | Add committed `test_snapshots/` and mainnet-fork rehearsal tests (`stellar snapshot create` + `Env::from_ledger_snapshot_file`) for `tella-policy` | `contracts/tella-policy/src/test.rs`, `contracts/tella-policy/test_snapshots/` |
