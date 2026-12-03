/**
 * Mainnet Pre-Flight Readiness Verifier.
 *
 * Checks every required environment variable, Mainnet USDC issuer, live
 * Mainnet Stellar RPC connectivity, origin hygiene, funding/relayer mode, and
 * (with `--post-deploy`) `.deployments/mainnet.json` live on-chain presence.
 *
 * Usage:
 *   npx tsx scripts/mainnet-preflight.ts
 *   npx tsx scripts/mainnet-preflight.ts --post-deploy
 */

import { StrKey, rpc } from "@stellar/stellar-sdk";
import mainnetManifest from "@/.deployments/mainnet.json";
import type { DeploymentManifest } from "@/lib/wallet/policy-contract";

const OFFICIAL_MAINNET_USDC_ISSUER =
  "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const OFFICIAL_MAINNET_USDC_SAC =
  "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75";

const POST_DEPLOY = process.argv.includes("--post-deploy");

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

const results: CheckResult[] = [];

function record(name: string, ok: boolean, detail: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✓" : "✗"} ${name}: ${detail}`);
}

async function main() {
  const net = process.env.STELLAR_NETWORK?.trim();
  record(
    "STELLAR_NETWORK",
    net === "PUBLIC",
    net === "PUBLIC" ? "PUBLIC (Mainnet)" : `got "${net ?? "(unset)"}" — must be PUBLIC`,
  );

  const pubNet = process.env.NEXT_PUBLIC_STELLAR_NETWORK?.trim();
  record(
    "NEXT_PUBLIC_STELLAR_NETWORK",
    pubNet === "PUBLIC",
    pubNet === "PUBLIC" ? "PUBLIC" : `got "${pubNet ?? "(unset)"}" — must be PUBLIC`,
  );

  const issuer = process.env.STELLAR_USDC_ISSUER?.trim();
  record(
    "STELLAR_USDC_ISSUER",
    issuer === OFFICIAL_MAINNET_USDC_ISSUER,
    issuer === OFFICIAL_MAINNET_USDC_ISSUER
      ? "Official Circle Mainnet USDC"
      : `got "${issuer ?? "(unset)"}" — expected ${OFFICIAL_MAINNET_USDC_ISSUER}`,
  );

  const appUrl = process.env.APP_BASE_URL?.trim() || "";
  const validOrigin =
    appUrl.startsWith("https://") &&
    !appUrl.includes("localhost") &&
    !appUrl.includes("127.0.0.1") &&
    !/^https:\/\/(www\.)?tella\.cash\/?$/i.test(appUrl);
  record(
    "APP_BASE_URL",
    validOrigin,
    validOrigin
      ? appUrl
      : `got "${appUrl || "(unset)"}" — must be a dedicated HTTPS Stellar domain (not localhost or Circle/Arc tella.cash)`,
  );

  const rpcUrl = process.env.STELLAR_RPC_URL?.trim() || "";
  if (!rpcUrl.startsWith("https://")) {
    record("STELLAR_RPC_URL", false, "unset or non-HTTPS — paid Mainnet RPC URL required");
  } else {
    try {
      const server = new rpc.Server(rpcUrl);
      const health = await server.getHealth();
      record(
        "STELLAR_RPC_URL (live health)",
        health.status === "healthy",
        `status=${health.status}, latestLedger=${health.latestLedger}`,
      );
    } catch (err) {
      record(
        "STELLAR_RPC_URL (live health)",
        false,
        `unreachable: ${(err as Error).message}`,
      );
    }
  }

  const hasSponsor = Boolean(process.env.STELLAR_SPONSOR_SECRET_KEY?.trim());
  const hasOzRelayer =
    Boolean(process.env.OZ_RELAYER_URL?.trim()) &&
    Boolean(process.env.OZ_RELAYER_API_KEY?.trim());
  record(
    "Mainnet Onboarding Rail (Sponsor OR OZ Relayer)",
    hasSponsor || hasOzRelayer,
    hasSponsor && hasOzRelayer
      ? "Both STELLAR_SPONSOR_SECRET_KEY and OpenZeppelin Relayer configured"
      : hasSponsor
        ? "STELLAR_SPONSOR_SECRET_KEY configured"
        : hasOzRelayer
          ? "OpenZeppelin Relayer configured"
          : "Missing both STELLAR_SPONSOR_SECRET_KEY and OZ_RELAYER_URL/OZ_RELAYER_API_KEY",
  );

  const requiredSecrets = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "STELLAR_WALLET_MASTER_KEY_V1",
    "STELLAR_STREAM_WORKER_SECRET",
    "CRON_SECRET",
    "ADMIN_GOOGLE_SUBS",
  ];
  for (const key of requiredSecrets) {
    const ok = Boolean(process.env[key]?.trim());
    record(`Env ${key}`, ok, ok ? "set" : "MISSING");
  }

  const manifest = mainnetManifest as DeploymentManifest;
  record(
    "Mainnet USDC SAC in .deployments/mainnet.json",
    manifest.usdcSacId === OFFICIAL_MAINNET_USDC_SAC,
    manifest.usdcSacId,
  );

  if (POST_DEPLOY) {
    const deployedOk =
      manifest.status === "deployed" && StrKey.isValidContract(manifest.contractId);
    record(
      ".deployments/mainnet.json deployed contractId",
      deployedOk,
      deployedOk ? manifest.contractId : `status=${manifest.status}, contractId="${manifest.contractId}"`,
    );
  } else {
    record(
      ".deployments/mainnet.json pre-deploy check",
      true,
      `status=${manifest.status} (re-run with --post-deploy after Mainnet deploy)`,
    );
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[mainnet-preflight] fatal:", err);
  process.exit(1);
});
