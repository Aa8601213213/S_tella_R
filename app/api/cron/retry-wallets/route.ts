import { NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/cron/auth";
import { listUsersNeedingWallet } from "@/lib/users/repository";
import { provisionWalletForUser } from "@/lib/wallet/provision";
import { notifyUser } from "@/lib/messaging/notify";
import { raiseAlert } from "@/lib/observability/alerts";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/cron/retry-wallets
 *
 * The retry job that lib/wallet/provision.ts has always claimed exists.
 *
 * Its comment says "none → pending → failed (Stellar funding or trustline
 * setup errored; retry job will pick up)", and the user is told "I couldn't
 * set up your wallet just now — I'll retry automatically". Neither was true
 * until this job landed: a user whose provisioning failed sat in
 * wallet_status='failed' forever, unable to receive or send.
 *
 * Also picks up users stuck in 'pending' past a grace period, which is what
 * a crash between markWalletPending and setWalletActive leaves behind.
 *
 * Retrying is safe: provisionWalletForUser persists the generated Stellar
 * address and encrypted secret before funding, so a retry resumes funding the
 * same account rather than creating a duplicate.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let users;
  try {
    users = await listUsersNeedingWallet();
  } catch (err) {
    console.error("[cron:retry-wallets] lookup failed", err);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }

  if (users.length === 0) {
    return NextResponse.json({ checked: 0, recovered: 0 });
  }

  console.log("[cron:retry-wallets] retrying", { count: users.length });

  let recovered = 0;
  let stillFailing = 0;

  // Sequential, not parallel. Avoids hammering Friendbot / Stellar Horizon on
  // behalf of every stuck user at once when recovering from an upstream blip.
  for (const user of users) {
    const ok = await provisionWalletForUser(user.id);
    if (!ok) {
      stillFailing++;
      continue;
    }
    recovered++;

    // They were told a retry would happen. Closing that loop is the point.
    try {
      await notifyUser({
        user,
        body: [
          "✅ Your wallet is ready.",
          "",
          'Ask me for your *address* to receive funds, or say *balance* to check it.',
        ].join("\n"),
      });
    } catch (err) {
      console.error("[cron:retry-wallets] ready notification failed", {
        userId: user.id,
        err,
      });
    }
  }

  console.log("[cron:retry-wallets] done", {
    checked: users.length,
    recovered,
    stillFailing,
  });

  // Users the retry couldn't rescue stay unable to send or receive. If this
  // keeps firing, Stellar provisioning isn't having a blip — something is broken.
  if (stillFailing > 0) {
    raiseAlert({
      kind: "wallet_provisioning_stuck",
      message: `${stillFailing} user${stillFailing === 1 ? "" : "s"} still cannot be provisioned a wallet after a retry.`,
      context: { checked: users.length, recovered, stillFailing },
    });
  }

  return NextResponse.json({ checked: users.length, recovered, stillFailing });
}
