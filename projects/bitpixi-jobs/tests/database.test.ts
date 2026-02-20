import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert/strict';
import { BitPixiDB } from '../src/db/database.ts';

describe('US-002: BitPixi Jobs Database Schema', () => {
  let db: BitPixiDB;

  beforeEach(() => {
    db = new BitPixiDB(':memory:');
  });

  afterEach(() => {
    db.close();
  });

  describe('Profile CRUD', () => {
    it('creates and retrieves a profile', () => {
      const id = db.createProfile({ name: 'BitPixi', bio: 'Developer', email: 'bp@example.com' });
      const profile = db.getProfile(id);
      assert.ok(profile);
      assert.equal(profile.name, 'BitPixi');
      assert.equal(profile.bio, 'Developer');
      assert.equal(profile.email, 'bp@example.com');
    });

    it('updates a profile', () => {
      const id = db.createProfile({ name: 'BitPixi' });
      db.updateProfile(id, { bio: 'Updated bio', portfolio_url: 'https://bitpixi.dev' });
      const profile = db.getProfile(id);
      assert.ok(profile);
      assert.equal(profile.bio, 'Updated bio');
      assert.equal(profile.portfolio_url, 'https://bitpixi.dev');
    });

    it('deletes a profile', () => {
      const id = db.createProfile({ name: 'BitPixi' });
      db.deleteProfile(id);
      assert.equal(db.getProfile(id), undefined);
    });
  });

  describe('Skill CRUD', () => {
    it('creates and retrieves a skill', () => {
      const id = db.createSkill({ name: 'TypeScript', category: 'language', proficiency_level: 4 });
      const skill = db.getSkill(id);
      assert.ok(skill);
      assert.equal(skill.name, 'TypeScript');
      assert.equal(skill.category, 'language');
      assert.equal(skill.proficiency_level, 4);
    });

    it('updates a skill', () => {
      const id = db.createSkill({ name: 'Python' });
      db.updateSkill(id, { proficiency_level: 5 });
      const skill = db.getSkill(id);
      assert.ok(skill);
      assert.equal(skill.proficiency_level, 5);
    });

    it('deletes a skill', () => {
      const id = db.createSkill({ name: 'Rust' });
      db.deleteSkill(id);
      assert.equal(db.getSkill(id), undefined);
    });
  });

  describe('JobListing CRUD', () => {
    it('creates and retrieves a job listing', () => {
      const id = db.createJobListing({ company: 'Acme Corp', title: 'Senior Dev', url: 'https://acme.com/jobs/1' });
      const job = db.getJobListing(id);
      assert.ok(job);
      assert.equal(job.company, 'Acme Corp');
      assert.equal(job.title, 'Senior Dev');
      assert.equal(job.status, 'saved');
    });

    it('lists job listings by status', () => {
      db.createJobListing({ company: 'A', title: 'Dev', status: 'saved' });
      db.createJobListing({ company: 'B', title: 'Dev', status: 'applied' });
      db.createJobListing({ company: 'C', title: 'Dev', status: 'saved' });
      const saved = db.listJobListings('saved');
      assert.equal(saved.length, 2);
      const all = db.listJobListings();
      assert.equal(all.length, 3);
    });

    it('updates a job listing', () => {
      const id = db.createJobListing({ company: 'Acme', title: 'Dev' });
      db.updateJobListing(id, { status: 'applied', notes: 'Applied via website' });
      const job = db.getJobListing(id);
      assert.ok(job);
      assert.equal(job.status, 'applied');
      assert.equal(job.notes, 'Applied via website');
    });

    it('deletes a job listing', () => {
      const id = db.createJobListing({ company: 'Acme', title: 'Dev' });
      db.deleteJobListing(id);
      assert.equal(db.getJobListing(id), undefined);
    });
  });

  describe('Application CRUD', () => {
    it('creates and retrieves an application', () => {
      const jobId = db.createJobListing({ company: 'Acme', title: 'Dev' });
      const appId = db.createApplication({ job_id: jobId, notes: 'Excited about this role' });
      const app = db.getApplication(appId);
      assert.ok(app);
      assert.equal(app.job_id, jobId);
      assert.equal(app.status, 'applied');
      assert.equal(app.notes, 'Excited about this role');
    });

    it('lists applications by job', () => {
      const jobId = db.createJobListing({ company: 'Acme', title: 'Dev' });
      db.createApplication({ job_id: jobId });
      db.createApplication({ job_id: jobId, status: 'interview' });
      const apps = db.listApplicationsByJob(jobId);
      assert.equal(apps.length, 2);
    });

    it('updates an application', () => {
      const jobId = db.createJobListing({ company: 'Acme', title: 'Dev' });
      const appId = db.createApplication({ job_id: jobId });
      db.updateApplication(appId, { status: 'interview', follow_up_date: '2026-03-01' });
      const app = db.getApplication(appId);
      assert.ok(app);
      assert.equal(app.status, 'interview');
      assert.equal(app.follow_up_date, '2026-03-01');
    });

    it('deletes an application', () => {
      const jobId = db.createJobListing({ company: 'Acme', title: 'Dev' });
      const appId = db.createApplication({ job_id: jobId });
      db.deleteApplication(appId);
      assert.equal(db.getApplication(appId), undefined);
    });

    it('cascades delete when job listing is removed', () => {
      const jobId = db.createJobListing({ company: 'Acme', title: 'Dev' });
      const appId = db.createApplication({ job_id: jobId });
      db.deleteJobListing(jobId);
      assert.equal(db.getApplication(appId), undefined);
    });
  });
});
