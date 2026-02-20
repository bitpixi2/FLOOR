/**
 * BitPixi Jobs - Entry point
 */

export const PROJECT_NAME = 'bitpixi-jobs';
export const VERSION = '0.1.0';

export interface JobListing {
  id: string;
  title: string;
  company: string;
  url: string;
  source: string;
  datePosted: string;
  status: 'new' | 'applied' | 'interviewing' | 'rejected' | 'offer';
}

export interface Application {
  id: string;
  jobId: string;
  appliedDate: string;
  status: JobListing['status'];
  notes: string;
}
