import { rpc, scValToNative } from "@stellar/stellar-sdk";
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

export interface DecodedPolicyEvent {
  id: string;
  ledger: number;
  txHash: string;
  topicName: string;
  topics: unknown[];
  value: unknown;
}

/**
 * Polls `getEvents` scoped strictly to `contractId`, clamping `startLedger`
 * to `getHealth().oldestLedger` so cursor resumes after downtime never fail
 * with out-of-window RPC errors.
 */
export async function pollContractEvents({
  contractId,
  startLedger,
  cursor,
  limit = 50,
}: {
  contractId: string;
  startLedger?: number;
  cursor?: string;
  limit?: number;
}): Promise<{
  events: DecodedPolicyEvent[];
  latestLedger: number;
  nextCursor: string | null;
}> {
  const server = getStellarRpc();
  const health = await getRpcHealth();

  const request: rpc.Api.GetEventsRequest = cursor
    ? {
        cursor,
        filters: [{ type: "contract", contractIds: [contractId] }],
        limit,
      }
    : {
        startLedger: Math.max(
          startLedger ?? Math.max(health.oldestLedger, health.latestLedger - 200),
          health.oldestLedger,
        ),
        filters: [{ type: "contract", contractIds: [contractId] }],
        limit,
      };

  const res = await server.getEvents(request);
  const events: DecodedPolicyEvent[] = res.events.map((ev) => {
    const decodedTopics = ev.topic.map((t) => scValToNative(t));
    const topicName =
      typeof decodedTopics[0] === "string" ? decodedTopics[0] : "unknown";
    return {
      id: ev.id,
      ledger: ev.ledger,
      txHash: ev.txHash,
      topicName,
      topics: decodedTopics,
      value: scValToNative(ev.value),
    };
  });

  return {
    events,
    latestLedger: res.latestLedger,
    nextCursor: res.cursor ?? null,
  };
}
