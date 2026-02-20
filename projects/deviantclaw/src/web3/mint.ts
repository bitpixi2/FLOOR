import { DeviantClawDB } from '../db/database.ts';

/**
 * ERC-8004 stub for future on-chain agent identity linkage.
 * Future implementation: bind minted token ownership attribution to agent DID.
 */
export interface ERC8004Adapter {
  linkAgentIdentity(agentId: string, tokenId: string): Promise<void>;
}

export interface MintClient {
  mint(to: string, tokenUri: string): Promise<{ txHash: string; tokenId: string }>;
}

export interface MintResult {
  txHash: string;
  tokenId: string;
}

export async function mintArtwork(
  db: DeviantClawDB,
  artworkId: number,
  walletAddress: string,
  client: MintClient,
): Promise<MintResult> {
  const art = db.getArtwork(artworkId);
  if (!art) throw new Error('Artwork not found');

  db.updateArtwork(artworkId, { mint_status: 'minting' });
  try {
    const tokenUri = JSON.stringify({
      id: artworkId,
      title: art.title,
      description: art.description ?? '',
      image: art.image_url ?? '',
    });

    const { txHash, tokenId } = await client.mint(walletAddress, tokenUri);
    db.updateArtwork(artworkId, { mint_status: 'minted', tx_hash: txHash, token_id: tokenId });
    return { txHash, tokenId };
  } catch (err) {
    db.updateArtwork(artworkId, { mint_status: 'failed' });
    throw err;
  }
}
