# FLOOR Agency — SEO & GEO Optimization Platform

A workflow-based agency platform for improving Search Engine Optimization (SEO) and Generative Engine Optimization (GEO) for businesses of all sizes.

## Overview

FLOOR Agency provides automated and agent-assisted SEO/GEO optimization services, powered by the FLOOR workflow orchestration engine.

## Service Tiers

### SMB (Small & Medium Business)
- Automated site audits and keyword research
- Content optimization recommendations
- Local SEO and map pack optimization
- Monthly reporting dashboards
- GEO optimization for AI search visibility

### Enterprise
- Custom workflow pipelines for large-scale SEO
- Multi-site and multi-region management
- Advanced GEO strategies for AI-powered search engines
- Dedicated agent clusters for continuous monitoring
- API integrations with existing marketing stacks
- White-label reporting

## Tech Stack

- **Language:** TypeScript (strict mode)
- **Runtime:** Node.js 22+
- **Database:** SQLite via `node:sqlite`
- **Testing:** `node:test` built-in test runner
- **Orchestration:** FLOOR antfarm workflows

## Getting Started

```bash
npm install
npm run typecheck
npm test
```

## Project Structure

```
src/
  index.ts          — Entry point and exports
  types.ts          — Core type definitions (Client, Audit, Campaign)
tests/
  scaffold.test.ts  — Project scaffold validation tests
```

## Status

🚧 Under active development — Story US-005: Initial scaffold
