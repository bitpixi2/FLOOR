import { BitPixiDB, type Profile, type Skill } from '../db/database.ts';

export const RESUME_ROUTE = '/resume';

type ResumeProject = { name: string; description: string; link?: string };
type ResumeExperience = { role: string; company: string; period: string; summary: string };

const DEFAULT_PROJECTS: ResumeProject[] = [
  { name: 'BitPixi Jobs', description: 'Job board aggregation and application tracking platform.' },
  { name: 'FLOOR', description: 'Workflow orchestration and agent automation tooling.' }
];

const DEFAULT_EXPERIENCE: ResumeExperience[] = [
  { role: 'Full-Stack Developer', company: 'Independent', period: '2024 - Present', summary: 'Building TypeScript products with automation and AI integrations.' }
];

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getPrimaryProfile(db: BitPixiDB): Profile {
  const row = db.raw().prepare('SELECT * FROM profile ORDER BY id ASC LIMIT 1').get() as Profile | undefined;
  if (row) return row;

  const id = db.createProfile({
    name: 'BitPixi',
    bio: 'Builder focused on practical products, clean UX, and reliable systems.',
    portfolio_url: 'https://portfolio.example.com',
    resume_url: 'https://resume.example.com',
    email: 'bitpixi@example.com',
    location: 'Remote'
  });
  return db.getProfile(id) as Profile;
}

export function getSkills(db: BitPixiDB): Skill[] {
  const rows = db.raw().prepare('SELECT * FROM skill ORDER BY proficiency_level DESC, name ASC').all() as unknown as Skill[];
  if (rows.length > 0) return rows;

  db.createSkill({ name: 'TypeScript', category: 'language', proficiency_level: 5 });
  db.createSkill({ name: 'Node.js', category: 'runtime', proficiency_level: 5 });
  db.createSkill({ name: 'SQLite', category: 'database', proficiency_level: 4 });
  return db.raw().prepare('SELECT * FROM skill ORDER BY proficiency_level DESC, name ASC').all() as unknown as Skill[];
}

export function renderResumePage(db: BitPixiDB): string {
  const profile = getPrimaryProfile(db);
  const skills = getSkills(db);

  const skillItems = skills
    .map((s) => `<li><strong>${escapeHtml(s.name)}</strong> <span class="muted">(${escapeHtml(s.category ?? 'general')} - ${s.proficiency_level ?? 1}/5)</span></li>`)
    .join('');

  const projectsHtml = DEFAULT_PROJECTS
    .map((p) => `<article class="card"><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.description)}</p></article>`)
    .join('');

  const experienceHtml = DEFAULT_EXPERIENCE
    .map((e) => `<article class="card"><h3>${escapeHtml(e.role)} · ${escapeHtml(e.company)}</h3><p class="muted">${escapeHtml(e.period)}</p><p>${escapeHtml(e.summary)}</p></article>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(profile.name)} — Resume</title>
  <style>
    :root { --bg:#0b1020; --panel:#141b2d; --text:#e6ebff; --muted:#9ba7d1; --accent:#7aa2ff; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--text); }
    .container { max-width: 1024px; margin: 0 auto; padding: 24px; }
    .hero { display:grid; gap:12px; margin-bottom: 24px; }
    .grid { display:grid; grid-template-columns: 1fr; gap: 16px; }
    .card { background: var(--panel); border: 1px solid #27304e; border-radius: 12px; padding: 16px; }
    h1,h2,h3 { margin:0 0 8px; }
    p,li { line-height: 1.5; }
    a { color: var(--accent); }
    .muted { color: var(--muted); }
    ul { margin: 0; padding-left: 20px; }
    @media (min-width: 768px) {
      .grid { grid-template-columns: 1fr 1fr; }
      .hero { grid-template-columns: 2fr 1fr; align-items: start; }
    }
  </style>
</head>
<body>
  <main class="container">
    <section class="hero" id="about">
      <article class="card">
        <h1>${escapeHtml(profile.name)}</h1>
        <p>${escapeHtml(profile.bio ?? '')}</p>
      </article>
      <article class="card" id="contact">
        <h2>Contact</h2>
        <p>Email: <a href="mailto:${escapeHtml(profile.email ?? '')}">${escapeHtml(profile.email ?? '')}</a></p>
        <p>Location: ${escapeHtml(profile.location ?? '')}</p>
        <p>Portfolio: <a href="${escapeHtml(profile.portfolio_url ?? '#')}">${escapeHtml(profile.portfolio_url ?? '')}</a></p>
      </article>
    </section>

    <section class="grid">
      <article class="card" id="skills">
        <h2>Skills</h2>
        <ul>${skillItems}</ul>
      </article>

      <article class="card" id="projects">
        <h2>Projects</h2>
        ${projectsHtml}
      </article>

      <article class="card" id="experience" style="grid-column:1/-1;">
        <h2>Experience</h2>
        ${experienceHtml}
      </article>
    </section>
  </main>
</body>
</html>`;
}
