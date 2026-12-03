/**
 * OpenZeppelin Relayer Channels client & CAP-51 passkey smart-account adapter.
 *
 * Replaces deprecated Launchtube with the 2026 Stellar standard:
 * OpenZeppelin Relayer (`@openzeppelin/relayer-plugin-channels`) for
 * fee-sponsored / gasless Soroban contract transactions, paired with
 * `smart-account-kit` (OpenZeppelin context rules + `secp256r1` passkeys).
 */

export interface OzRelayerConfig {
  url: string;
  apiKey: string;
}

export interface RelayedTxResponse {
  transactionId: string;
  hash: string;
  status: string;
}

export function getOzRelayerConfig(): OzRelayerConfig | null {
  const url = process.env.OZ_RELAYER_URL?.trim();
  const apiKey = process.env.OZ_RELAYER_API_KEY?.trim();
  if (!url || !apiKey) return null;
  return { url: url.replace(/\/$/, ""), apiKey };
}

export function isOzRelayerConfigured(): boolean {
  return getOzRelayerConfig() !== null;
}

/**
 * Submits a signed Soroban authorization / transaction XDR to an OpenZeppelin
 * Relayer Channels endpoint for gasless fee-sponsored submission on Stellar.
 */
export async function submitViaOzRelayer({
  xdr,
  funcXdr,
  authEntriesXdr,
  fetchImpl = fetch,
}: {
  xdr?: string;
  funcXdr?: string;
  authEntriesXdr?: string[];
  fetchImpl?: typeof fetch;
}): Promise<RelayedTxResponse> {
  const cfg = getOzRelayerConfig();
  if (!cfg) {
    throw new Error(
      "OpenZeppelin Relayer is not configured (set OZ_RELAYER_URL and OZ_RELAYER_API_KEY)",
    );
  }
  if (!xdr && !funcXdr) {
    throw new Error("submitViaOzRelayer requires either `xdr` or `funcXdr`");
  }

  const payload = xdr
    ? { xdr }
    : { func: funcXdr, auth: authEntriesXdr ?? [] };

  const res = await fetchImpl(`${cfg.url}/api/v1/relayers/stellar/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`OpenZeppelin Relayer failed (HTTP ${res.status}): ${text}`);
  }

  const body = (await res.json()) as {
    id?: string;
    transactionId?: string;
    hash?: string;
    status?: string;
  };
  return {
    transactionId: body.transactionId ?? body.id ?? "",
    hash: body.hash ?? "",
    status: body.status ?? "submitted",
  };
}
