import { PrintJobStatus } from '../models/job';
import { PrintError } from '../models/error';

/**
 * Types of events that can be emitted for print jobs.
 */
export enum JobEventType {
  /** Job enqueued, waiting for printer */
  JOB_STARTED = 'job_started',

  /** Job being sent to printer */
  JOB_PROCESSING = 'job_processing',

  /** Job completed successfully */
  JOB_COMPLETED = 'job_completed',

  /** Job failed (permanent error) */
  JOB_FAILED = 'job_failed',

  /** Job cancelled by user */
  JOB_CANCELLED = 'job_cancelled',

  /** Job retrying after failure */
  JOB_RETRYING = 'job_retrying'
}

/**
 * Event emitted during print job lifecycle.
 */
export interface JobEvent {
  type: JobEventType;
  jobId: string;
  deviceId: string;
  status: PrintJobStatus;
  timestamp: Date;
  error?: PrintError;
  progress?: number;  // 0-100 for progress tracking
}

/**
 * Create a job event.
 */
export function createJobEvent(
  type: JobEventType,
  jobId: string,
  deviceId: string,
  status: PrintJobStatus,
  options: {
    error?: PrintError;
    progress?: number;
  } = {}
): JobEvent {
  return {
    type,
    jobId,
    deviceId,
    status,
    timestamp: new Date(),
    error: options.error,
    progress: options.progress
  };
}
