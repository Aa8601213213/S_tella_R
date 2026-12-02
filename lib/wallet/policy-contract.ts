import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import {
  isMainnet,
  networkPassphrase,
  stellarNetwork,
} from "@/lib/wallet/network";
import { getStellarRpc } from "@/lib/wallet/rpc";
import { decryptSecretKey } from "@/lib/wallet/secret-envelope";
import testnetManifest from "@/.deployments/testnet.json";
import mainnetManifest from "@/.deployments/mainnet.json";

/**
 * Typed Stellar RPC wrapper for `contracts/tella-policy` (`TellaPolicyContract`).
 *
 * Resolution order for the active contract ID:
 *   1. `STELLAR_POLICY_CONTRACT_ID` env override (must be a valid `C...` StrKey)
 *   2. Committed manifest `.deployments/mainnet.json` or `.deployments/testnet.json`
 *
 * Returns `null` when no contract has been deployed for the active network yet
 * so callers can degrade gracefully to off-chain checks without ever faking an
 * on-chain invocation.
 */

export interface DeploymentManifest {
  network: "TESTNET" | "PUBLIC";
  protocol: number;
  contractName: string;
  contractId: string;
  usdcSacId: string;
  wasmHash?: string | null;
  admin?: string | null;
  status: "pending_deploy" | "deployed";
  deployedAt: string | null;
  deployTxHash: string | null;
  smokeTxHash?: string | null;
}

export interface OnChainPolicy {
  max_single: bigint;
  daily_limit: bigint;
  hold_threshold: bigint;
  hold_duration_secs: bigint;
  guardian: string | null;
}

export function getDeploymentManifest(): DeploymentManifest {
  return (isMainnet() ? mainnetManifest : testnetManifest) as DeploymentManifest;
}

export function getPolicyContractId(): string | null {
  const override = process.env.STELLAR_POLICY_CONTRACT_ID?.trim();
  if (override) {
    if (!StrKey.isValidContract(override)) {
      throw new Error(
        `STELLAR_POLICY_CONTRACT_ID is not a valid Stellar contract address ("C...")`,
      );
    }
    return override;
  }

  const fromManifest = getDeploymentManifest().contractId.trim();
  if (!fromManifest) return null;
  if (!StrKey.isValidContract(fromManifest)) {
    throw new Error(
      `Invalid contractId in .deployments/${stellarNetwork().toLowerCase()}.json`,
    );
  }
  return fromManifest;
}

/** Converts a decimal USDC amount string (up to 7 decimals) into i128 stroops. */
export function usdcToStroops(amount: string): bigint {
  const trimmed = amount.trim();
  if (!/^\d+(?:\.\d{1,7})?$/.test(trimmed)) {
    throw new Error(`Invalid USDC amount for Stellar 7-decimal stroops: "${amount}"`);
  }
  const [whole, frac = ""] = trimmed.split(".");
  const padded = frac.padEnd(7, "0");
  return BigInt(whole) * BigInt(10_000_000) + BigInt(padded);
}

/**
 * Simulates a read-only `is_frozen(owner)` call against `TellaPolicyContract`.
 * Returns `null` if no contract is deployed on the active network.
 */
export async function readOnChainFrozen(ownerAddress: string): Promise<boolean | null> {
  const contractId = getPolicyContractId();
  if (!contractId) return null;

  const server = getStellarRpc();
  const sourceAccount = await server.getAccount(ownerAddress);
  const contract = new Contract(contractId);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: networkPassphrase(),
  })
    .addOperation(
      contract.call("is_frozen", new Address(ownerAddress).toScVal()),
    )
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error(
      `Policy contract simulation failed: ${"error" in sim ? sim.error : "no result"}`,
    );
  }

  return Boolean(scValToNative(sim.result.retval));
}

/**
 * Invokes `send_or_hold(owner, to, amount)` on `TellaPolicyContract` via
 * Stellar RPC (`prepareTransaction` -> sign -> `sendTransaction` -> `pollTransaction`).
 */
export async function invokePolicySendOrHold({
  ownerAddress,
  secretCiphertext,
  toAddress,
  amountUsdc,
}: {
  ownerAddress: string;
  secretCiphertext: string;
  toAddress: string;
  amountUsdc: string;
}): Promise<{ txHash: string; outcome: unknown }> {
  const contractId = getPolicyContractId();
  if (!contractId) {
    throw new Error(
      `No TellaPolicyContract deployed for ${stellarNetwork()} — deploy contracts/tella-policy first`,
    );
  }

  const server = getStellarRpc();
  const account = await server.getAccount(ownerAddress);
  const contract = new Contract(contractId);
  const stroops = usdcToStroops(amountUsdc);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: networkPassphrase(),
  })
    .addOperation(
      contract.call(
        "send_or_hold",
        new Address(ownerAddress).toScVal(),
        new Address(toAddress).toScVal(),
        nativeToScVal(stroops, { type: "i128" }),
      ),
    )
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(tx);
  const secret = decryptSecretKey(secretCiphertext);
  prepared.sign(Keypair.fromSecret(secret));

  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(`Policy contract sendTransaction failed: ${sent.hash}`);
  }

  const final = await server.pollTransaction(sent.hash);
  if (final.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    throw new Error(
      `Policy contract transaction did not succeed (${final.status}): ${sent.hash}`,
    );
  }

  const outcome = final.returnValue ? scValToNative(final.returnValue) : null;
  return { txHash: sent.hash, outcome };
}
