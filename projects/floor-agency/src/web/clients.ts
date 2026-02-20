/**
 * FLOOR Agency - Client Dashboard
 */
import { AgencyDB, type Client, type Campaign } from '../db/database.ts';

export const CLIENTS_ROUTE = '/clients';
export const CLIENT_DETAIL_ROUTE = '/clients/:id';

function esc(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function tierBadge(tier: string): string {
  const color = tier === 'enterprise' ? '#c084fc' : '#60a5fa';
  return `<span class="badge" style="background:${color}">${esc(tier.toUpperCase())}</span>`;
}

export interface ClientWithCampaigns {
  client: Client;
  campaigns: Campaign[];
}

export function getClientWithCampaigns(db: AgencyDB, clientId: number): ClientWithCampaigns | undefined {
  const client = db.getClient(clientId);
  if (!client) return undefined;
  const campaigns = db.listCampaignsByClient(clientId);
  return { client, campaigns };
}

export interface AddClientInput {
  name: string;
  tier?: string;
  domain?: string;
  contact_email?: string;
  contact_name?: string;
}

export function addClient(db: AgencyDB, input: AddClientInput): number {
  return db.createClient({
    name: input.name,
    tier: input.tier ?? 'smb',
    domain: input.domain ?? '',
    contact_email: input.contact_email ?? '',
    contact_name: input.contact_name ?? '',
  });
}

const CSS = `
:root { --bg:#0b1020; --panel:#141b2d; --text:#e6ebff; --muted:#9ba7d1; --accent:#7aa2ff; }
* { box-sizing: border-box; }
body { margin:0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); }
.container { max-width: 1024px; margin: 0 auto; padding: 24px; }
h1,h2 { margin: 0 0 16px; }
.card { background: var(--panel); border: 1px solid #27304e; border-radius: 12px; padding: 16px; margin-bottom: 12px; }
.badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; color: #000; margin-left: 8px; }
.muted { color: var(--muted); font-size: 13px; }
a { color: var(--accent); text-decoration: none; }
form { background: var(--panel); border-radius: 12px; padding: 16px; margin-top: 16px; }
label { display: block; margin-bottom: 8px; }
input, select { width: 100%; padding: 8px; background: var(--bg); color: var(--text); border: 1px solid #27304e; border-radius: 6px; }
button { background: var(--accent); color: #000; border: none; border-radius: 6px; padding: 10px 20px; cursor: pointer; margin-top: 8px; }
.status-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
.status-active { background: #22c55e; }
.status-draft { background: #94a3b8; }
.status-paused { background: #f59e0b; }
.status-completed { background: #7aa2ff; }
`;

export function renderClientListPage(db: AgencyDB): string {
  const clients = db.listClients();

  const rows = clients.map(c => {
    const campaigns = db.listCampaignsByClient(c.id ?? 0);
    const activeCt = campaigns.filter(cp => cp.status === 'active').length;
    return `
      <div class="card">
        <a href="/clients/${c.id}"><strong>${esc(c.name)}</strong></a>${tierBadge(c.tier ?? 'smb')}
        <div class="muted">${esc(c.domain ?? '')} · ${campaigns.length} campaigns (${activeCt} active)</div>
      </div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Clients — FLOOR Agency</title><style>${CSS}</style></head>
<body><main class="container">
  <h1>Clients</h1>
  <div id="client-list">${rows || '<p class="muted">No clients yet.</p>'}</div>
  <form id="add-client-form" method="POST" action="/clients">
    <h2>Add Client</h2>
    <label>Name <input name="name" required /></label>
    <label>Domain <input name="domain" /></label>
    <label>Tier <select name="tier"><option value="smb">SMB</option><option value="enterprise">Enterprise</option></select></label>
    <label>Contact Email <input name="contact_email" type="email" /></label>
    <label>Contact Name <input name="contact_name" /></label>
    <button type="submit">Add Client</button>
  </form>
</main></body></html>`;
}

export function renderClientDetailPage(db: AgencyDB, clientId: number): string | null {
  const data = getClientWithCampaigns(db, clientId);
  if (!data) return null;
  const { client, campaigns } = data;

  const campaignRows = campaigns.map(cp => {
    const dotClass = `status-${cp.status ?? 'draft'}`;
    return `
      <div class="card">
        <span class="status-dot ${dotClass}"></span>
        <strong>${esc(cp.name)}</strong> <span class="muted">(${esc(cp.type ?? 'seo')})</span>
        <div class="muted">Status: ${esc(cp.status ?? 'draft')} · ${cp.start_date ? `Started ${esc(cp.start_date)}` : 'Not started'}</div>
      </div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(client.name)} — FLOOR Agency</title><style>${CSS}</style></head>
<body><main class="container">
  <p><a href="/clients">← Back to Clients</a></p>
  <h1>${esc(client.name)}${tierBadge(client.tier ?? 'smb')}</h1>
  <div class="card">
    <p>Domain: <a href="https://${esc(client.domain ?? '')}">${esc(client.domain ?? '')}</a></p>
    <p>Contact: ${esc(client.contact_name ?? '')} (${esc(client.contact_email ?? '')})</p>
  </div>
  <h2>Campaigns (${campaigns.length})</h2>
  <div id="campaigns">${campaignRows || '<p class="muted">No campaigns yet.</p>'}</div>
</main></body></html>`;
}
