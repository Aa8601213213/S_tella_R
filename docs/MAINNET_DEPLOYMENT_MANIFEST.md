# Tella Stellar — Full Mainnet Deployment Inventory & Cutover Runbook

This document is the authoritative inventory of **every component, database, smart contract, worker, webhook, secret, and verification gate** required to take `tella-cash/S_tella_R` live on **Stellar Mainnet** (and unlock Drips Wave Band B/A & SCF Build readiness).

---

## 1. Full Deployment Inventory (7 Components)

| # | Component | Exact Artifact / Source | Where to Deploy | Mainnet Endpoint / Address |
|---|-----------|-------------------------|-----------------|----------------------------|
| **1** | **Smart Contract (`tella-policy`)** | `contracts/tella-policy` (`soroban-sdk` v27, `wasm32v1-none`, `15.26 KB`) | **Stellar Mainnet** (`Public Global Stellar Network ; September 2015`) | USDC SAC: `CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75`<br>Classic Issuer: `GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN`<br>Admin: **Hardware / Multisig `G...`** |
| **2** | **Mainnet Database** | `migrations/0001_*.sql` → `migrations/0029_onchain_policy_hold_id.sql` (29 SQL files + RLS) | **Fresh Mainnet Supabase Project** *(never reuse Testnet DB)* | Postgres + RLS enabled + PITR backups |
| **3** | **Next.js 16 Web App, Confirm UI & Webhooks** | `app/` (35 routes incl. `/api/health/stellar`, `/.well-known/stellar.toml`, `/confirm/[token]`, `/panic`, `/api/whatsapp/*`, `/api/telegram`) | **Vercel Production** (`mamavee/s-tella-r`) | Dedicated HTTPS domain (`https://stellar.tella.cash` or `https://s-tella-r.vercel.app`) — **never** `tella.cash` |
| **4** | **Always-On RPC Event Worker** | `workers/stellar-stream-worker.ts` via `Dockerfile.worker` + `fly.toml` | **Fly.io** (or Railway / Render Background Worker) | Runs with `STELLAR_EVENT_SOURCE=rpc` polling `tella-policy` events via Stellar RPC `getEvents` |
| **5** | **Scheduled Cron Jobs** | `.github/workflows/cron.yml` (`/api/cron/release-holds`, `/api/cron/retry-wallets`, `/api/cron/cleanup`) | **GitHub Actions** (`tella-cash/S_tella_R`) | Requires repo secrets `APP_BASE_URL` & `CRON_SECRET` matching Vercel |
| **6** | **Messaging Channel Webhooks** | `set-telegram-webhook.ts`, `set-telegram-commands.ts`, Meta Cloud API / Twilio WhatsApp | **Telegram Bot API** + **Meta Developer Portal / Twilio Console** | `https://<mainnet-domain>/api/telegram` and `https://<mainnet-domain>/api/whatsapp/meta` (or `/api/whatsapp`) |
| **7** | **Gasless Onboarding / Monitoring** | Funded XLM Sponsor Account (`STELLAR_SPONSOR_SECRET_KEY`) **or** OpenZeppelin Relayer (`OZ_RELAYER_URL` + `OZ_RELAYER_API_KEY`) + OpenZeppelin Monitor | **Stellar Mainnet + OpenZeppelin Relayer/Monitor** | Alerts on `ContractPausedEvent`, `ContractUpgradedEvent`, `AccountFrozenEvent`, and low XLM sponsor balance |

---

## 2. Complete Mainnet Environment Variables Matrix

### A. Vercel Production (`mamavee/s-tella-r`)
| Variable | Mainnet Value / Source | Required |
|----------|------------------------|----------|
| `APP_BASE_URL` | `https://stellar.tella.cash` (pin **before** any user registers WebAuthn passkeys!) | Yes |
| `STELLAR_NETWORK` | `PUBLIC` | Yes |
| `NEXT_PUBLIC_STELLAR_NETWORK` | `PUBLIC` | Yes |
| `STELLAR_USDC_ISSUER` | `GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN` | Yes |
| `STELLAR_USDC_SAC_ADDRESS` | `CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75` | Yes |
| `STELLAR_RPC_URL` | Paid Mainnet RPC URL (QuickNode, Validation Cloud, Blockdaemon, Ankr, Nodies, or Quasar) | Yes |
| `STELLAR_POLICY_CONTRACT_ID` | Deployed Mainnet `C...` ID (matches `.deployments/mainnet.json`) | Yes |
| `STELLAR_USE_POLICY_CONTRACT` | `true` | Yes |
| `STELLAR_SPONSOR_SECRET_KEY` | Funded Mainnet XLM sponsor `S...` key (for 0-XLM account + trustline creation) | Yes (or OZ Relayer) |
| `OZ_RELAYER_URL` / `OZ_RELAYER_API_KEY` | OpenZeppelin Relayer Channels endpoint + API key | Optional (for passkey smart accounts) |
| `STELLAR_WALLET_MASTER_KEY_V1` | KMS-backed / 32-byte base64 key (migrate to KMS or passkey smart accounts for real funds) | Yes |
| `STELLAR_STREAM_WORKER_SECRET` | 32-byte random bearer secret shared with Fly.io worker | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Fresh Mainnet Supabase project credentials | Yes |
| `CRON_SECRET` | Random bearer secret shared with GitHub Actions `cron.yml` | Yes |
| `ADMIN_GOOGLE_SUBS` / `ADMIN_SESSION_SECRET` | Comma-separated Google subject IDs for `/admin` + cookie signing secret | Yes |
| `ALERT_WEBHOOK_URL` | Slack / Discord webhook for `transfer_unknown`, `account_frozen`, and RPC sync alerts | Recommended |
| `TELLA_MAX_SEND_USDC` / `TELLA_DAILY_SEND_LIMIT_USDC` / `TELLA_HOLD_THRESHOLD_USDC` | Soft-launch safety caps (e.g. `100` / `500` / `200`) | Recommended at launch |
| WhatsApp / Telegram vars | `META_WHATSAPP_*` (or `TWILIO_*`) + `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | Yes |

### B. Fly.io Worker (`fly.toml`)
`APP_BASE_URL`, `STELLAR_NETWORK=PUBLIC`, `STELLAR_EVENT_SOURCE=rpc`, `STELLAR_RPC_URL`, `STELLAR_USDC_ISSUER=GA5Z...KZVN`, `STELLAR_POLICY_CONTRACT_ID=<mainnet-C-id>`, `STELLAR_STREAM_WORKER_SECRET`.

### C. GitHub Actions Secrets (`tella-cash/S_tella_R`)
`APP_BASE_URL`, `CRON_SECRET`.

---

## 3. Step-by-Step Mainnet Cutover Sequence

```powershell
# Step 1: Run pre-deploy preflight check against your Mainnet .env
npx tsx scripts/mainnet-preflight.ts

# Step 2: Deploy tella-policy to Stellar Mainnet (requires funded Mainnet XLM alias + multisig admin G-addr)
pwsh scripts/deploy-policy-contract.ps1 `
  -Network mainnet `
  -SourceAccount <your-funded-mainnet-alias> `
  -AdminAddress <your-hardware-or-multisig-G-address>

# Step 3: Execute one verifiable Mainnet smoke tx (set_policy + small send_or_hold)
#         and commit updated .deployments/mainnet.json to main
git add .deployments/mainnet.json
git commit -m "chore(mainnet): record verified Stellar Mainnet tella-policy deployment"
git push origin main

# Step 4: Apply all 29 SQL migrations (0001..0029) to your fresh Mainnet Supabase DB

# Step 5: Set Mainnet env vars on Vercel (`mamavee/s-tella-r`) and deploy
vercel deploy --prod --yes

# Step 6: Deploy Fly.io RPC event worker & set GitHub cron secrets
fly deploy -c fly.toml
gh secret set APP_BASE_URL --repo tella-cash/S_tella_R --body "https://stellar.tella.cash"
gh secret set CRON_SECRET  --repo tella-cash/S_tella_R --body "<your-cron-secret>"

# Step 7: Post-deploy live verification
npx tsx scripts/mainnet-preflight.ts --post-deploy
npx tsx scripts/verify-deployments.ts --live
curl -s https://stellar.tella.cash/api/health/stellar
curl -s https://stellar.tella.cash/.well-known/stellar.toml
```
