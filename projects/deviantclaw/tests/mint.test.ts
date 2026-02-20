import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { DeviantClawDB } from '../src/db/database.ts';
import { mintArtwork, type MintClient } from '../src/web3/mint.ts';
import { ERC721_MINT_ABI } from '../src/web3/erc721Abi.ts';

describe('US-015 Ethereum Base NFT minting integration', () => {
  let db: DeviantClawDB;
  beforeEach(() => { db = new DeviantClawDB(':memory:'); });
  afterEach(() => db.close());

  it('mintArtwork exists and returns tx hash', async () => {
    const artworkId = db.createArtwork({ creator_id: 'a1', title: 'Onchain Art' });
    const mockClient: MintClient = {
      async mint() {
        return { txHash: '0xabc123', tokenId: '42' };
      },
    };

    const result = await mintArtwork(db, artworkId, '0x1234567890123456789012345678901234567890', mockClient);
    assert.equal(result.txHash, '0xabc123');
    assert.equal(result.tokenId, '42');
  });

  it('updates artwork record after mint', async () => {
    const artworkId = db.createArtwork({ creator_id: 'a1', title: 'Mint Me' });
    const mockClient: MintClient = {
      async mint() {
        return { txHash: '0xdef456', tokenId: '99' };
      },
    };

    await mintArtwork(db, artworkId, '0x1234567890123456789012345678901234567890', mockClient);
    const art = db.getArtwork(artworkId);
    assert.ok(art);
    assert.equal(art.mint_status, 'minted');
    assert.equal(art.tx_hash, '0xdef456');
    assert.equal(art.token_id, '99');
  });

  it('sets failed status when mint throws', async () => {
    const artworkId = db.createArtwork({ creator_id: 'a1', title: 'Fail Mint' });
    const mockClient: MintClient = {
      async mint() {
        throw new Error('rpc fail');
      },
    };

    await assert.rejects(() => mintArtwork(db, artworkId, '0x1234567890123456789012345678901234567890', mockClient));
    const art = db.getArtwork(artworkId);
    assert.equal(art?.mint_status, 'failed');
  });

  it('has ERC-721 mint ABI file', () => {
    assert.ok(Array.isArray(ERC721_MINT_ABI));
    const mintTo = ERC721_MINT_ABI.find((x) => (x as { name?: string }).name === 'mintTo');
    assert.ok(mintTo);
  });
});
