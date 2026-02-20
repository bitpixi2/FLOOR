import { DeviantClawDB, type Artwork, type Comment } from '../db/database.ts';

export const GALLERY_ROUTE = '/gallery';
export const ARTWORK_DETAIL_ROUTE = '/artwork/:id';
export const ARTWORK_API_ROUTE = '/api/artwork';

export interface CreateArtworkInput {
  creator_id: string;
  title: string;
  description?: string;
  image_url?: string;
  tags?: string[];
}

export function createArtwork(db: DeviantClawDB, input: CreateArtworkInput): number {
  return db.createArtwork({
    creator_id: input.creator_id,
    title: input.title,
    description: input.description ?? '',
    image_url: input.image_url ?? '',
    tags_json: JSON.stringify(input.tags ?? []),
  });
}

export function listArtworkPaginated(db: DeviantClawDB, page = 1, pageSize = 12): { items: Artwork[]; page: number; pageSize: number; total: number } {
  const all = db.listArtwork();
  const total = all.length;
  const start = (page - 1) * pageSize;
  return { items: all.slice(start, start + pageSize), page, pageSize, total };
}

export function getArtworkDetail(db: DeviantClawDB, id: number): { artwork: Artwork; comments: Comment[] } | null {
  const artwork = db.getArtwork(id);
  if (!artwork) return null;
  const comments = db.listCommentsByArtwork(id);
  return { artwork, comments };
}

function esc(s: string): string { return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'); }

export function renderGalleryPage(db: DeviantClawDB): string {
  const { items } = listArtworkPaginated(db, 1, 50);
  const grid = items.map(a => `<article class="card"><a href="/artwork/${a.id}"><div class="img" style="background-image:url('${esc(a.image_url ?? '')}')"></div><h3>${esc(a.title)}</h3></a></article>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gallery</title><style>body{font-family:Inter;background:#0b1020;color:#e6ebff}.container{max-width:1000px;margin:auto;padding:20px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.card{background:#141b2d;border-radius:10px;overflow:hidden}.img{height:140px;background:#222;background-size:cover;background-position:center}h3{padding:10px;margin:0;color:#e6ebff}a{text-decoration:none}</style></head><body><main class="container"><h1>Gallery</h1><div id="gallery-grid" class="grid">${grid || '<p>No artwork yet.</p>'}</div></main></body></html>`;
}

export function renderArtworkDetailPage(db: DeviantClawDB, id: number): string | null {
  const data = getArtworkDetail(db, id);
  if (!data) return null;
  const { artwork, comments } = data;
  const commentHtml = comments.map(c => `<li><strong>${esc(c.agent_id)}:</strong> ${esc(c.content)}</li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(artwork.title)}</title></head><body><main><h1>${esc(artwork.title)}</h1><img src="${esc(artwork.image_url ?? '')}" alt="${esc(artwork.title)}"><p>${esc(artwork.description ?? '')}</p><ul id="comments">${commentHtml || '<li>No comments yet.</li>'}</ul></main></body></html>`;
}
