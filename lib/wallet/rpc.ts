import { rpc } from "@stellar/stellar-sdk";
import { stellarRpcUrl } from "@/lib/wallet/network";

/**
 * Stellar RPC client for smart-contract simulation, invocation, and event
 * polling (preferred over Horizon for Soroban contracts and Protocol 27+).
 */

let _rpcServer: rpc.Server | null = null;

export function getStellarRpc(): rpc.Server {
  if (_rpcServer) return _rpcServer;
  _rpcServer = new rpc.Server(stellarRpcUrl());
  return _rpcServer;
}

export interface RpcHealthSummary {
  status: string;
  latestLedger: number;
  oldestLedger: number;
  ledgerRetentionWindow: number;
}

export async function getRpcHealth(): Promise<RpcHealthSummary> {
  const health = await getStellarRpc().getHealth();
  return {
    status: health.status,
    latestLedger: health.latestLedger,
    oldestLedger: health.oldestLedger,
    ledgerRetentionWindow: health.ledgerRetentionWindow,
  };
}
