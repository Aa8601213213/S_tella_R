/**
 * Mainnet sponsored-reserves account provisioning tests.
 * Run with `pnpm test`. Exits non-zero on any failure.
 */

import { Account, Keypair, Networks, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { buildSponsoredAccountCreationXdr } from "./stellar";

const MAINNET_USDC = {
  code: "USDC",
  issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
};

const sponsorKeypair = Keypair.random();
const userKeypair = Keypair.random();
const sponsorAccount = new Account(sponsorKeypair.publicKey(), "100");

const xdr = buildSponsoredAccountCreationXdr({
  sponsorAccount,
  sponsorKeypair,
  userKeypair,
  asset: MAINNET_USDC,
  passphrase: Networks.PUBLIC,
});

const parsed = TransactionBuilder.fromXDR(xdr, Networks.PUBLIC) as Transaction;

type Check = [string, () => boolean];

const CHECKS: Check[] = [
  ["builds exactly 4 atomic operations", () => parsed.operations.length === 4],
  [
    "op 0 is beginSponsoringFutureReserves for user",
    () =>
      parsed.operations[0].type === "beginSponsoringFutureReserves" &&
      parsed.operations[0].sponsoredId === userKeypair.publicKey(),
  ],
  [
    "op 1 is createAccount with 0 XLM starting balance",
    () =>
      parsed.operations[1].type === "createAccount" &&
      parsed.operations[1].destination === userKeypair.publicKey() &&
      Number(parsed.operations[1].startingBalance) === 0,
  ],
  [
    "op 2 is changeTrust for official USDC sourced by user",
    () =>
      parsed.operations[2].type === "changeTrust" &&
      parsed.operations[2].source === userKeypair.publicKey(),
  ],
  [
    "op 3 is endSponsoringFutureReserves sourced by user",
    () =>
      parsed.operations[3].type === "endSponsoringFutureReserves" &&
      parsed.operations[3].source === userKeypair.publicKey(),
  ],
  ["envelope carries both sponsor and user signatures", () => parsed.signatures.length === 2],
];

let passed = 0;
const failures: string[] = [];

for (const [name, fn] of CHECKS) {
  let ok = false;
  try {
    ok = fn();
  } catch (err) {
    failures.push(`  ✗ ${name} threw: ${(err as Error).message}`);
    continue;
  }
  if (ok) passed++;
  else failures.push(`  ✗ ${name}`);
}

console.log(`sponsored-reserves: ${passed}/${CHECKS.length} passed`);
if (failures.length) {
  console.error("\nFailures:\n" + failures.join("\n"));
  process.exit(1);
}
