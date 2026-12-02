import { NextResponse } from "next/server";
import { isMainnet, stellarNetwork, usdcSacAddress } from "@/lib/wallet/network";
import { getRpcHealth } from "@/lib/wallet/rpc";
import {
  getDeploymentManifest,
  getPolicyContractId,
} from "@/lib/wallet/policy-contract";

export const dynamic = "force-dynamic";

/**
 * GET /api/health/stellar
 *
 * Public read-only status endpoint exposing the active Stellar network,
 * live Stellar RPC ledger health, and deployed `tella-policy` smart contract
 * manifest (zero secrets or private keys).
 */
export async function GET() {
  const network = stellarNetwork();
  const manifest = getDeploymentManifest();
  const contractId = getPolicyContractId();
  const explorerBase = isMainnet()
    ? "https://stellar.expert/explorer/public/contract"
    : "https://stellar.expert/explorer/testnet/contract";

  try {
    const rpcHealth = await getRpcHealth();
    return NextResponse.json({
      ok: true,
      network,
      rpc: rpcHealth,
      usdcSacId: usdcSacAddress(),
      policyContract: {
        name: manifest.contractName,
        status: contractId ? "deployed" : manifest.status,
        contractId,
        deployedAt: manifest.deployedAt,
        deployTxHash: manifest.deployTxHash,
        explorerUrl: contractId ? `${explorerBase}/${contractId}` : null,
      },
    });
  } catch (err) {
    console.error("[health:stellar] RPC health check failed", err);
    return NextResponse.json(
      {
        ok: false,
        network,
        rpc: null,
        usdcSacId: usdcSacAddress(),
        policyContract: {
          name: manifest.contractName,
          status: contractId ? "deployed" : manifest.status,
          contractId,
          deployedAt: manifest.deployedAt,
          deployTxHash: manifest.deployTxHash,
          explorerUrl: contractId ? `${explorerBase}/${contractId}` : null,
        },
        error: "Stellar RPC unreachable",
      },
      { status: 503 },
    );
  }
}
