import { ethers } from "ethers";

// ── EIP-712 Domain & Types ──────────────────────────────────────
// Veritas uses EIP-712 structured data signing so Ledger devices
// can render the manifest fields in Clear Signing mode (ERC-7730).

export const VERITAS_DOMAIN: ethers.TypedDataDomain = {
  name: "Veritas",
  version: "1",
  chainId: 16600, // 0G testnet
};

export const VERITAS_TYPES = {
  VeritasManifest: [
    { name: "veritasId", type: "string" },
    { name: "contentHash", type: "bytes32" },
    { name: "timestamp", type: "uint256" },
    { name: "action", type: "string" },
  ],
};

export type VeritasAction = "CERTIFY_AUTHENTIC" | "FLAG_SUSPICIOUS";

export function buildTypedValue(
  veritasId: string,
  contentHash: string,
  isoTimestamp: string,
  action: VeritasAction = "CERTIFY_AUTHENTIC",
) {
  return {
    veritasId,
    contentHash,
    timestamp: BigInt(Math.floor(new Date(isoTimestamp).getTime() / 1000)),
    action,
  };
}

/** Sign the manifest → returns { signature, signerAddress } */
export async function signManifest(
  privateKey: string,
  veritasId: string,
  contentHash: string,
  isoTimestamp: string,
  action: VeritasAction = "CERTIFY_AUTHENTIC",
) {
  const wallet = new ethers.Wallet(privateKey);
  const value = buildTypedValue(veritasId, contentHash, isoTimestamp, action);
  const signature = await wallet.signTypedData(VERITAS_DOMAIN, VERITAS_TYPES, value);
  return { signature, signerAddress: wallet.address };
}

/** Recover signer address from signature → compare to expected */
export function verifySig(
  veritasId: string,
  contentHash: string,
  isoTimestamp: string,
  action: VeritasAction,
  signature: string,
): string {
  const value = buildTypedValue(veritasId, contentHash, isoTimestamp, action);
  return ethers.verifyTypedData(VERITAS_DOMAIN, VERITAS_TYPES, value, signature);
}
