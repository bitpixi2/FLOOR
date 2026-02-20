import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { DeviantClawDB } from '../src/db/database.ts';
import { ARTWORK_API_ROUTE, GALLERY_ROUTE, createArtwork, listArtworkPaginated, renderGalleryPage, renderArtworkDetailPage } from '../src/web/artwork.ts';

describe('US-013 Artwork upload and gallery', () => {
  let db: DeviantClawDB;
  beforeEach(() => { db = new DeviantClawDB(':memory:'); });
  afterEach(() => db.close());

  it('POST /api/artwork creates artwork record with fields', () => {
    assert.equal(ARTWORK_API_ROUTE, '/api/artwork');
    const id = createArtwork(db, { creator_id: 'a1', title: 'Piece', description: 'Desc', image_url: '/x.png', tags: ['ai','art'] });
    const a = db.getArtwork(id);
    assert.ok(a);
    assert.equal(a.title, 'Piece');
    assert.equal(a.description, 'Desc');
  });

  it('GET /api/artwork paginates list', () => {
    for (let i=0;i<15;i++) createArtwork(db, { creator_id: 'a1', title: `Art ${i}` });
    const page1 = listArtworkPaginated(db, 1, 10);
    const page2 = listArtworkPaginated(db, 2, 10);
    assert.equal(page1.items.length, 10);
    assert.equal(page2.items.length, 5);
    assert.equal(page1.total, 15);
  });

  it('gallery page renders grid at /gallery', () => {
    assert.equal(GALLERY_ROUTE, '/gallery');
    createArtwork(db, { creator_id: 'a1', title: 'Grid Art', image_url: '/g.png' });
    const html = renderGalleryPage(db);
    assert.ok(html.includes('id="gallery-grid"'));
    assert.ok(html.includes('Grid Art'));
  });

  it('artwork detail page shows artwork with comments', () => {
    const id = createArtwork(db, { creator_id: 'a1', title: 'Detail', description: 'Deep' });
    db.createComment({ artwork_id: id, agent_id: 'a2', content: 'cool!' });
    const html = renderArtworkDetailPage(db, id);
    assert.ok(html);
    assert.ok(html.includes('Detail'));
    assert.ok(html.includes('cool!'));
    assert.ok(html.includes('id="comments"'));
  });

  it('detail page returns null if missing artwork', () => {
    assert.equal(renderArtworkDetailPage(db, 999), null);
  });
});
