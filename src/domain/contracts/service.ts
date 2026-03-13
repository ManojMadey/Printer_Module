import { PrinterDevice } from '../models/printer';
import { PrinterCapability } from '../models/capability';
import { PrinterStatus } from '../models/status';
import { NormalizedReceiptPayload } from '../models/receipt';
import { NormalizedLabelPayload } from '../models/label';
import { PrintJobResult } from '../models/result';
import { PrintJob, PrintJobOptions } from '../models/job';
import { DeviceEventType } from '../events/device-event';
import { JobEventType } from '../events/job-event';

/**
 * Main entry point for all printer operations.
 * Apps interact with this interface only; implementation is platform-agnostic.
 */
export interface IPrinterService {
  /**
   * Initialize the printer service.
   * Must be called once before other operations.
   *
   * @param options - Initialization options
   * @returns Promise that resolves when service is ready
   */
  initialize(options?: PrinterServiceOptions): Promise<void>;

  /**
   * Clean up resources.
   * Call when app is terminating.
   */
  dispose(): Promise<void>;

  // ==================== DISCOVERY & CONNECTION ====================

  /**
   * Discover all available printers.
   *
   * @returns List of discovered printer devices
   */
  discoverPrinters(): Promise<PrinterDevice[]>;

  /**
   * Connect to a specific printer.
   *
   * @param deviceId - Unique device ID from discovery
   * @throws PrintError if connection fails
   */
  connectPrinter(deviceId: string): Promise<void>;

  /**
   * Disconnect from a printer.
   *
   * @param deviceId - Device ID to disconnect
   */
  disconnectPrinter(deviceId: string): Promise<void>;

  /**
   * Get currently connected printer.
   *
   * @returns Connected device or undefined
   */
  getConnectedPrinter(): Promise<PrinterDevice | undefined>;

  // ==================== STATUS & CAPABILITIES ====================

  /**
   * Get current status of a printer.
   *
   * @param deviceId - Device ID to query
   * @returns Current printer status
   */
  getPrinterStatus(deviceId: string): Promise<PrinterStatus>;

  /**
   * Get capabilities of a printer.
   *
   * @param deviceId - Device ID to query
   * @returns Printer capabilities
   */
  getPrinterCapabilities(deviceId: string): Promise<PrinterCapability>;

  // ==================== PRINTING ====================

  /**
   * Print a receipt on the specified device.
   *
   * @param deviceId - Target printer ID
   * @param payload - Normalized receipt data
   * @param options - Print options (copies, cut paper, etc.)
   * @returns Print job result
   * @throws PrintError on validation or device error
   */
  printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload,
    options?: PrintJobOptions
  ): Promise<PrintJobResult>;

  /**
   * Print a label on the specified device.
   *
   * @param deviceId - Target printer ID
   * @param payload - Normalized label data
   * @param options - Print options (copies, sample, etc.)
   * @returns Print job result
   * @throws PrintError on validation or device error
   */
  printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload,
    options?: PrintJobOptions
  ): Promise<PrintJobResult>;

  // ==================== JOB MANAGEMENT ====================

  /**
   * Get job by ID.
   *
   * @param jobId - Job identifier
   * @returns Print job details or undefined
   */
  getJob(jobId: string): Promise<PrintJob | undefined>;

  /**
   * Cancel a print job.
   *
   * @param jobId - Job ID to cancel
   * @throws PrintError if job not found or already completed
   */
  cancelJob(jobId: string): Promise<void>;

  /**
   * Get all active print jobs.
   *
   * @returns List of current jobs
   */
  getActiveJobs(): Promise<PrintJob[]>;

  // ==================== EVENTS ====================

  /**
   * Subscribe to device events.
   *
   * @param event - Event type to listen for
   * @param listener - Callback function
   */
  on(event: DeviceEventType | JobEventType | string, listener: (event: any) => void): void;

  /**
   * Unsubscribe from events.
   *
   * @param event - Event type
   * @param listener - Callback to remove
   */
  off(event: DeviceEventType | JobEventType | string, listener: (event: any) => void): void;

  /**
   * Subscribe once and auto-unsubscribe.
   *
   * @param event - Event type
   * @param listener - Callback function
   */
  once(event: DeviceEventType | JobEventType | string, listener: (event: any) => void): void;

  // ==================== MOCK MODE (for testing) ====================

  /**
   * Enable mock adapter for testing without physical printers.
   * Subsequent operations use simulated printer behavior.
   *
   * @param enabled - True to enable mock mode
   */
  setMockMode(enabled: boolean): void;

  /**
   * Check if mock mode is active.
   *
   * @returns True if using mock adapter
   */
  isMockMode(): boolean;

  /**
   * Get mock adapter (for test setup).
   *
   * @returns Mock adapter instance
   */
  getMockAdapter(): any;  // IMockAdapter type
}

export interface PrinterServiceOptions {
  /** Auto-discover printers on init */
  autoDiscovery?: boolean;

  /** Interval for continuous discovery (milliseconds) */
  discoveryIntervalMs?: number;

  /** Enable verbose logging */
  debug?: boolean;

  /** Platform-specific options */
  platformOptions?: Record<string, unknown>;
}
