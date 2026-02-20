/**
 * BitPixi Jobs — Application Tracker Dashboard
 */
import { BitPixiDB } from '../db/database.ts';

export const DASHBOARD_ROUTE = '/dashboard';

const STATUS_COLUMNS = ['applied', 'screening', 'interview', 'offer', 'rejected', 'accepted'] as const;

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export interface DashboardApp {
  applicationId: number;
  jobId: number;
  company: string;
  title: string;
  status: string;
  date_applied: string;
  notes: string;
}

export function getDashboardApps(db: BitPixiDB): DashboardApp[] {
  const sql = `
    SELECT a.id as applicationId, a.job_id as jobId, j.company, j.title,
           a.status, a.date_applied, a.notes
    FROM application a
    JOIN job_listing j ON j.id = a.job_id
    ORDER BY a.date_applied DESC
  `;
  return db.raw().prepare(sql).all() as unknown as DashboardApp[];
}

export function groupByStatus(apps: DashboardApp[]): Record<string, DashboardApp[]> {
  const groups: Record<string, DashboardApp[]> = {};
  for (const col of STATUS_COLUMNS) {
    groups[col] = [];
  }
  for (const app of apps) {
    const key = app.status;
    if (!groups[key]) groups[key] = [];
    groups[key].push(app);
  }
  return groups;
}

export interface NewApplicationInput {
  company: string;
  title: string;
  url?: string;
  notes?: string;
}

export function createApplicationFromForm(db: BitPixiDB, input: NewApplicationInput): number {
  const jobId = db.createJobListing({
    company: input.company,
    title: input.title,
    url: input.url,
    status: 'applied',
  });
  return db.createApplication({
    job_id: jobId,
    status: 'applied',
    notes: input.notes ?? '',
  });
}

export function updateApplicationStatus(db: BitPixiDB, applicationId: number, newStatus: string): void {
  db.updateApplication(applicationId, { status: newStatus });
}

export function renderDashboardPage(db: BitPixiDB): string {
  const apps = getDashboardApps(db);
  const grouped = groupByStatus(apps);

  const columns = STATUS_COLUMNS.map(col => {
    const items = (grouped[col] ?? [])
      .map(a => `
        <div class="app-card" data-id="${a.applicationId}">
          <strong>${escapeHtml(a.company)}</strong> — ${escapeHtml(a.title)}
          <div class="muted">${escapeHtml(a.date_applied)}</div>
          <div class="notes">${escapeHtml(a.notes)}</div>
          <select class="status-select" name="status" data-app-id="${a.applicationId}">
            ${STATUS_COLUMNS.map(s => `<option value="${s}"${s === a.status ? ' selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>`)
      .join('');

    return `<div class="column"><h3>${col} (${(grouped[col] ?? []).length})</h3>${items}</div>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BitPixi Jobs — Dashboard</title>
  <style>
    :root { --bg:#0b1020; --panel:#141b2d; --text:#e6ebff; --muted:#9ba7d1; --accent:#7aa2ff; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--text); }
    .container { max-width: 1200px; margin: 0 auto; padding: 24px; }
    h1 { margin-bottom: 16px; }
    .board { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 24px; }
    .column { background: var(--panel); border-radius: 12px; padding: 12px; }
    .column h3 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; color: var(--muted); }
    .app-card { background: var(--bg); border: 1px solid #27304e; border-radius: 8px; padding: 10px; margin-bottom: 8px; }
    .muted { color: var(--muted); font-size: 12px; }
    .notes { font-size: 13px; margin: 4px 0; }
    .status-select { background: var(--panel); color: var(--text); border: 1px solid #27304e; border-radius: 4px; padding: 4px; width: 100%; }
    form { background: var(--panel); border-radius: 12px; padding: 16px; }
    form h2 { margin: 0 0 12px; }
    label { display: block; margin-bottom: 8px; }
    input, textarea { width: 100%; padding: 8px; background: var(--bg); color: var(--text); border: 1px solid #27304e; border-radius: 6px; }
    button { background: var(--accent); color: #000; border: none; border-radius: 6px; padding: 10px 20px; cursor: pointer; margin-top: 8px; }
  </style>
</head>
<body>
  <main class="container">
    <h1>Application Tracker</h1>
    <div class="board" id="board">${columns}</div>
    <form id="new-app-form" method="POST" action="/dashboard/apply">
      <h2>New Application</h2>
      <label>Company <input name="company" required /></label>
      <label>Title <input name="title" required /></label>
      <label>URL <input name="url" type="url" /></label>
      <label>Notes <textarea name="notes" rows="2"></textarea></label>
      <button type="submit">Add Application</button>
    </form>
  </main>
</body>
</html>`;
}
