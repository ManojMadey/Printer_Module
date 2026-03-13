import { PrintError } from './error';

/**
 * Result of a print job execution.
 */
export interface PrintJobResult {
  /** Job ID that was executed */
  jobId: string;

  /** Device ID that processed the job */
  deviceId: string;

  /** Whether the job succeeded */
  success: boolean;

  /** Error details if failed */
  error?: PrintError;

  /** Number of actual copies printed (may differ from requested) */
  copiesPrinted: number;

  /** Duration in milliseconds */
  durationMs: number;

  /** Raw response from device (for debugging) */
  deviceResponse?: Buffer;

  /** Timestamp of result */
  timestamp: Date;
}

/**
 * Builder for creating PrintJobResult instances.
 */
export class PrintJobResultBuilder {
  private result: Partial<PrintJobResult> = {
    copiesPrinted: 0,
    timestamp: new Date(),
    success: true
  };

  setJobId(jobId: string): this {
    this.result.jobId = jobId;
    return this;
  }

  setDeviceId(deviceId: string): this {
    this.result.deviceId = deviceId;
    return this;
  }

  setSuccess(success: boolean): this {
    this.result.success = success;
    return this;
  }

  setError(error: PrintError): this {
    this.result.error = error;
    this.result.success = false;
    return this;
  }

  setCopiesPrinted(copies: number): this {
    this.result.copiesPrinted = copies;
    return this;
  }

  setDurationMs(duration: number): this {
    this.result.durationMs = duration;
    return this;
  }

  setDeviceResponse(response: Buffer): this {
    this.result.deviceResponse = response;
    return this;
  }

  build(): PrintJobResult {
    if (this.result.jobId === undefined) throw new Error('Job ID is required');
    if (this.result.deviceId === undefined) throw new Error('Device ID is required');
    if (this.result.durationMs === undefined) throw new Error('Duration is required');

    return {
      jobId: this.result.jobId,
      deviceId: this.result.deviceId,
      success: this.result.success ?? true,
      error: this.result.error,
      copiesPrinted: this.result.copiesPrinted ?? 0,
      durationMs: this.result.durationMs,
      deviceResponse: this.result.deviceResponse,
      timestamp: this.result.timestamp ?? new Date()
    };
  }
}
