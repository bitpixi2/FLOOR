#!/usr/bin/env node
/**
 * FLOOR Agency - SEO Audit CLI
 * Usage: node src/seo/cli.ts audit <url>
 */
import { AgencyDB } from '../db/database.ts';
import { analyzeAudit, runAuditAndSave, formatAuditCli } from './audit.ts';

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  return res.text();
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];
  const url = args[1];

  if (command !== 'audit' || !url) {
    console.log('Usage: node src/seo/cli.ts audit <url>');
    process.exit(1);
  }

  console.log(`Fetching ${url}...`);
  const html = await fetchHtml(url);

  // If we have a DB path, persist; otherwise just analyze
  const dbPath = args[2];
  const campaignIdStr = args[3];

  let result;
  if (dbPath && campaignIdStr) {
    const db = new AgencyDB(dbPath);
    result = runAuditAndSave(db, parseInt(campaignIdStr, 10), url, html);
    db.close();
  } else {
    result = analyzeAudit(url, html);
  }

  console.log(formatAuditCli(result));
}

main().catch(err => {
  console.error('Audit failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
