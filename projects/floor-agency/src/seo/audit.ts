/**
 * FLOOR Agency - SEO Audit Engine
 * Analyzes HTML content and produces structured audit results.
 */
import { AgencyDB } from '../db/database.ts';

export interface AuditResult {
  url: string;
  title: string | null;
  metaDescription: string | null;
  headings: HeadingInfo[];
  images: ImageInfo[];
  score: number;
  issues: AuditIssue[];
}

export interface HeadingInfo {
  level: number;  // 1-6
  text: string;
}

export interface ImageInfo {
  src: string;
  alt: string | null;
  hasAlt: boolean;
}

export interface AuditIssue {
  type: 'title' | 'meta' | 'headings' | 'images' | 'performance';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  recommendation: string;
}

/**
 * Parse HTML and extract SEO-relevant elements.
 * This is a lightweight regex-based parser (no external deps).
 */
export function parseHtml(html: string): { title: string | null; metaDescription: string | null; headings: HeadingInfo[]; images: ImageInfo[] } {
  // Title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]?.trim() ?? null;

  // Meta description
  const metaMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*\/?>/i)
    ?? html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*\/?>/i);
  const metaDescription = metaMatch?.[1]?.trim() ?? null;

  // Headings
  const headings: HeadingInfo[] = [];
  const headingRe = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let hMatch: RegExpExecArray | null;
  while ((hMatch = headingRe.exec(html)) !== null) {
    const level = parseInt(hMatch[1] ?? '1', 10);
    const text = (hMatch[2] ?? '').replace(/<[^>]*>/g, '').trim();
    headings.push({ level, text });
  }

  // Images
  const images: ImageInfo[] = [];
  const imgRe = /<img[^>]*>/gi;
  let iMatch: RegExpExecArray | null;
  while ((iMatch = imgRe.exec(html)) !== null) {
    const tag = iMatch[0] ?? '';
    const srcMatch = tag.match(/src=["']([^"']*)["']/i);
    const altMatch = tag.match(/alt=["']([^"']*)["']/i);
    const src = srcMatch?.[1] ?? '';
    const alt = altMatch?.[1] ?? null;
    images.push({ src, alt, hasAlt: altMatch !== null && (alt?.length ?? 0) > 0 });
  }

  return { title, metaDescription, headings, images };
}

/**
 * Analyze parsed HTML and generate issues + score.
 */
export function analyzeAudit(url: string, html: string): AuditResult {
  const { title, metaDescription, headings, images } = parseHtml(html);
  const issues: AuditIssue[] = [];
  let score = 100;

  // Title checks
  if (!title) {
    issues.push({ type: 'title', severity: 'critical', message: 'Missing <title> tag', recommendation: 'Add a descriptive title tag (50-60 characters).' });
    score -= 25;
  } else if (title.length < 10) {
    issues.push({ type: 'title', severity: 'medium', message: 'Title tag is too short', recommendation: 'Expand title to 50-60 characters for better SEO.' });
    score -= 10;
  } else if (title.length > 60) {
    issues.push({ type: 'title', severity: 'low', message: 'Title tag is too long', recommendation: 'Keep title under 60 characters to avoid truncation in SERPs.' });
    score -= 5;
  }

  // Meta description checks
  if (!metaDescription) {
    issues.push({ type: 'meta', severity: 'high', message: 'Missing meta description', recommendation: 'Add a meta description (150-160 characters).' });
    score -= 15;
  } else if (metaDescription.length < 50) {
    issues.push({ type: 'meta', severity: 'medium', message: 'Meta description is too short', recommendation: 'Expand to 150-160 characters.' });
    score -= 8;
  }

  // Heading checks
  const h1s = headings.filter(h => h.level === 1);
  if (h1s.length === 0) {
    issues.push({ type: 'headings', severity: 'high', message: 'Missing H1 tag', recommendation: 'Add exactly one H1 tag with primary keyword.' });
    score -= 15;
  } else if (h1s.length > 1) {
    issues.push({ type: 'headings', severity: 'medium', message: `Multiple H1 tags found (${h1s.length})`, recommendation: 'Use only one H1 per page.' });
    score -= 8;
  }

  // Image alt checks
  const imagesWithoutAlt = images.filter(i => !i.hasAlt);
  if (imagesWithoutAlt.length > 0) {
    issues.push({
      type: 'images',
      severity: imagesWithoutAlt.length > 3 ? 'high' : 'medium',
      message: `${imagesWithoutAlt.length} image(s) missing alt text`,
      recommendation: 'Add descriptive alt text to all images for accessibility and SEO.'
    });
    score -= Math.min(imagesWithoutAlt.length * 3, 15);
  }

  return { url, title, metaDescription, headings, images, score: Math.max(0, score), issues };
}

/**
 * Run audit and persist to database.
 */
export function runAuditAndSave(db: AgencyDB, campaignId: number, url: string, html: string): AuditResult {
  const result = analyzeAudit(url, html);
  db.createSeoAudit({
    campaign_id: campaignId,
    url,
    score: result.score,
    issues_json: JSON.stringify(result.issues),
  });
  return result;
}

/**
 * Format audit result for CLI output.
 */
export function formatAuditCli(result: AuditResult): string {
  const lines: string[] = [
    `SEO Audit: ${result.url}`,
    `Score: ${result.score}/100`,
    '',
    `Title: ${result.title ?? '(missing)'}`,
    `Meta Description: ${result.metaDescription ?? '(missing)'}`,
    `Headings: ${result.headings.length} found`,
    `Images: ${result.images.length} total, ${result.images.filter(i => !i.hasAlt).length} missing alt`,
    '',
  ];

  if (result.issues.length > 0) {
    lines.push('Issues:');
    for (const issue of result.issues) {
      lines.push(`  [${issue.severity.toUpperCase()}] ${issue.message}`);
      lines.push(`    → ${issue.recommendation}`);
    }
  } else {
    lines.push('No issues found!');
  }

  return lines.join('\n');
}
