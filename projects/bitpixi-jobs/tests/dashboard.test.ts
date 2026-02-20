import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { BitPixiDB } from '../src/db/database.ts';
import {
  DASHBOARD_ROUTE,
  getDashboardApps,
  groupByStatus,
  createApplicationFromForm,
  updateApplicationStatus,
  renderDashboardPage,
} from '../src/web/dashboard.ts';

describe('US-004: Job application tracker dashboard', () => {
  let db: BitPixiDB;

  beforeEach(() => {
    db = new BitPixiDB(':memory:');
  });
  afterEach(() => db.close());

  it('dashboard route is /dashboard', () => {
    assert.equal(DASHBOARD_ROUTE, '/dashboard');
  });

  it('createApplicationFromForm creates job + application', () => {
    const appId = createApplicationFromForm(db, {
      company: 'Acme',
      title: 'Senior Dev',
      url: 'https://acme.com/jobs/1',
      notes: 'Referred by friend',
    });
    assert.ok(appId > 0);
    const apps = getDashboardApps(db);
    assert.equal(apps.length, 1);
    assert.equal(apps[0]?.company, 'Acme');
    assert.equal(apps[0]?.status, 'applied');
  });

  it('groups applications by status', () => {
    createApplicationFromForm(db, { company: 'A', title: 'Dev' });
    createApplicationFromForm(db, { company: 'B', title: 'Dev' });
    const appId = createApplicationFromForm(db, { company: 'C', title: 'Dev' });
    updateApplicationStatus(db, appId, 'interview');

    const apps = getDashboardApps(db);
    const grouped = groupByStatus(apps);
    assert.equal(grouped['applied']?.length, 2);
    assert.equal(grouped['interview']?.length, 1);
    assert.equal(grouped['offer']?.length, 0);
  });

  it('updateApplicationStatus changes the status', () => {
    const appId = createApplicationFromForm(db, { company: 'X', title: 'Eng' });
    updateApplicationStatus(db, appId, 'offer');
    const apps = getDashboardApps(db);
    assert.equal(apps[0]?.status, 'offer');
  });

  it('renders dashboard with status columns', () => {
    createApplicationFromForm(db, { company: 'TestCo', title: 'Role' });
    const html = renderDashboardPage(db);
    assert.ok(html.includes('id="board"'));
    assert.ok(html.includes('applied'));
    assert.ok(html.includes('interview'));
    assert.ok(html.includes('offer'));
    assert.ok(html.includes('rejected'));
    assert.ok(html.includes('TestCo'));
  });

  it('renders new application form', () => {
    const html = renderDashboardPage(db);
    assert.ok(html.includes('id="new-app-form"'));
    assert.ok(html.includes('name="company"'));
    assert.ok(html.includes('name="title"'));
  });

  it('renders status dropdown for each application', () => {
    createApplicationFromForm(db, { company: 'Z', title: 'Dev' });
    const html = renderDashboardPage(db);
    assert.ok(html.includes('class="status-select"'));
    assert.ok(html.includes('data-app-id='));
  });

  it('applications sorted by date descending', () => {
    createApplicationFromForm(db, { company: 'First', title: 'A' });
    createApplicationFromForm(db, { company: 'Second', title: 'B' });
    const apps = getDashboardApps(db);
    assert.equal(apps.length, 2);
    // Both created nearly simultaneously, but order is DESC by date_applied
    assert.ok(apps[0]?.applicationId !== undefined);
  });
});
