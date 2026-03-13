import { v4 as uuidv4 } from 'uuid';
import { EventEmitter } from 'events';
import {
  IPrinterService,
  PrinterServiceOptions,
  IPrinterAdapter,
  IMockAdapter,
  PrinterDevice,
  PrinterCapability,
  PrinterStatus,
  NormalizedReceiptPayload,
  NormalizedLabelPayload,
  PrintJobResult,
  PrintJob,
  PrintJobOptions,
  PrintJobStatus,
  PrintJobType,
  PrintJobBuilder,
  PrintError,
  PrintErrorCode,
  DeviceEventType,
  JobEventType,
  createJobEvent,
  validateReceiptPayload,
  validateLabelPayload
} from '@domain/index';
import { MockAdapter } from '@infrastructure/adapter';
import { EscPosRenderer, LabelRenderer } from '@infrastructure/renderer';

/**
 * Main entry point for printer operations.
 * Provides a unified API for device discovery, connection, and printing.
 * Platform-agnostic: delegates to adapter for platform-specific logic.
 */
export class PrinterService implements IPrinterService {
  private static instance: PrinterService;

  private adapter: IPrinterAdapter;
  private mockAdapter: MockAdapter | null = null;
  private useMockMode: boolean = false;

  private devices: Map<string, PrinterDevice> = new Map();
  private jobs: Map<string, PrintJob> = new Map();
  private connectedDeviceId?: string;

  private eventEmitter = new EventEmitter();
  private discoveryInterval?: NodeJS.Timeout;

  private options: PrinterServiceOptions = {};
  private initialized: boolean = false;

  /**
   * Get or create singleton instance.
   */
  static getInstance(): PrinterService {
    if (!PrinterService.instance) {
      PrinterService.instance = new PrinterService();
    }
    return PrinterService.instance;
  }

  /**
   * Private constructor for singleton.
   */
  private constructor() {
    // Default to mock adapter for testing
    this.mockAdapter = new MockAdapter();
    this.adapter = this.mockAdapter;
  }

  // ==================== LIFECYCLE ====================

  async initialize(options: PrinterServiceOptions = {}): Promise<void> {
    if (this.initialized) {
      return;
    }

    this.options = options;

    // Set up event listeners on adapter
    this.adapter.on('device:found', (event) => {
      this.eventEmitter.emit(DeviceEventType.DEVICE_FOUND, event);
    });
    this.adapter.on('device:lost', (event) => {
      this.eventEmitter.emit(DeviceEventType.DEVICE_LOST, event);
    });
    this.adapter.on('device:connected', (event) => {
      this.eventEmitter.emit(DeviceEventType.DEVICE_CONNECTED, event);
    });
    this.adapter.on('device:disconnected', (event) => {
      this.eventEmitter.emit(DeviceEventType.DEVICE_DISCONNECTED, event);
    });

    // Auto-discover if requested
    if (options.autoDiscovery) {
      await this.startDiscovery();
    }

    this.initialized = true;
  }

  async dispose(): Promise<void> {
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
      this.discoveryInterval = undefined;
    }

    if (this.connectedDeviceId) {
      await this.disconnectPrinter(this.connectedDeviceId);
    }

    this.eventEmitter.removeAllListeners();
    this.devices.clear();
    this.jobs.clear();
    this.initialized = false;
  }

  // ==================== DISCOVERY & CONNECTION ====================

  async discoverPrinters(): Promise<PrinterDevice[]> {
    const discovered = await this.adapter.discoverPrinters();

    // Update internal device cache
    for (const device of discovered) {
      this.devices.set(device.id, device);
    }

    return discovered;
  }

  async connectPrinter(deviceId: string): Promise<void> {
    let device = this.devices.get(deviceId);

    if (!device) {
      // Try to discover if not already known
      const discovered = await this.discoverPrinters();
      device = discovered.find((d) => d.id === deviceId);

      if (!device) {
        throw new PrintError(
          `Printer ${deviceId} not found`,
          PrintErrorCode.DEVICE_NOT_FOUND,
          { isRetryable: false }
        );
      }
    }

    try {
      await this.adapter.connect(device);
      this.connectedDeviceId = deviceId;
      device.isConnected = true;
      device.lastConnectedAt = new Date();
    } catch (error) {
      const printError = error instanceof PrintError
        ? error
        : new PrintError(
            `Failed to connect to ${deviceId}`,
            PrintErrorCode.TRANSPORT_ERROR,
            { cause: error as Error, isRetryable: true }
          );
      throw printError;
    }
  }

  async disconnectPrinter(deviceId: string): Promise<void> {
    const device = this.devices.get(deviceId);
    if (device) {
      await this.adapter.disconnect(deviceId);
      device.isConnected = false;
      if (this.connectedDeviceId === deviceId) {
        this.connectedDeviceId = undefined;
      }
    }
  }

  async getConnectedPrinter(): Promise<PrinterDevice | undefined> {
    if (!this.connectedDeviceId) {
      return undefined;
    }
    return this.devices.get(this.connectedDeviceId);
  }

  // ==================== STATUS & CAPABILITIES ====================

  async getPrinterStatus(deviceId: string): Promise<PrinterStatus> {
    try {
      return await this.adapter.getStatus(deviceId);
    } catch (error) {
      throw this.wrapAdapterError(error, 'Failed to get printer status');
    }
  }

  async getPrinterCapabilities(deviceId: string): Promise<PrinterCapability> {
    try {
      return await this.adapter.getCapabilities(deviceId);
    } catch (error) {
      throw this.wrapAdapterError(error, 'Failed to get printer capabilities');
    }
  }

  // ==================== PRINTING ====================

  async printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload,
    options: PrintJobOptions = {}
  ): Promise<PrintJobResult> {
    // Validate payload
    try {
      validateReceiptPayload(payload);
    } catch (error) {
      throw new PrintError(
        `Invalid receipt payload: ${error instanceof Error ? error.message : String(error)}`,
        PrintErrorCode.INVALID_PAYLOAD,
        { isRetryable: false }
      );
    }

    // Create job
    const jobId = uuidv4();
    const job = new PrintJobBuilder()
      .setId(jobId)
      .setDeviceId(deviceId)
      .setType(PrintJobType.RECEIPT)
      .setPayload(payload)
      .setOptions(options)
      .setStatus(PrintJobStatus.PENDING)
      .build();

    this.jobs.set(jobId, job);

    // Emit job started event
    this.eventEmitter.emit(JobEventType.JOB_STARTED, createJobEvent(
      JobEventType.JOB_STARTED,
      jobId,
      deviceId,
      PrintJobStatus.PENDING
    ));

    try {
      // Execute print
      const startTime = Date.now();
      job.status = PrintJobStatus.PROCESSING;
      job.startedAt = new Date();

      const result = await this.adapter.printReceipt(deviceId, payload);

      job.status = PrintJobStatus.COMPLETED;
      job.completedAt = new Date();

      // Emit job completed event
      this.eventEmitter.emit(JobEventType.JOB_COMPLETED, createJobEvent(
        JobEventType.JOB_COMPLETED,
        jobId,
        deviceId,
        PrintJobStatus.COMPLETED
      ));

      return result;

    } catch (error) {
      job.status = PrintJobStatus.FAILED;
      job.completedAt = new Date();
      job.error = error instanceof PrintError
        ? error
        : new PrintError(
            'Print job failed',
            PrintErrorCode.PRINTER_ERROR,
            { cause: error as Error, isRetryable: true }
          );

      // Emit job failed event
      this.eventEmitter.emit(JobEventType.JOB_FAILED, createJobEvent(
        JobEventType.JOB_FAILED,
        jobId,
        deviceId,
        PrintJobStatus.FAILED,
        { error: job.error }
      ));

      throw job.error;
    }
  }

  async printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload,
    options: PrintJobOptions = {}
  ): Promise<PrintJobResult> {
    // Validate payload
    try {
      validateLabelPayload(payload);
    } catch (error) {
      throw new PrintError(
        `Invalid label payload: ${error instanceof Error ? error.message : String(error)}`,
        PrintErrorCode.INVALID_PAYLOAD,
        { isRetryable: false }
      );
    }

    // Create job
    const jobId = uuidv4();
    const job = new PrintJobBuilder()
      .setId(jobId)
      .setDeviceId(deviceId)
      .setType(PrintJobType.LABEL)
      .setPayload(payload)
      .setOptions(options)
      .setStatus(PrintJobStatus.PENDING)
      .build();

    this.jobs.set(jobId, job);

    // Emit job started event
    this.eventEmitter.emit(JobEventType.JOB_STARTED, createJobEvent(
      JobEventType.JOB_STARTED,
      jobId,
      deviceId,
      PrintJobStatus.PENDING
    ));

    try {
      // Execute print
      const startTime = Date.now();
      job.status = PrintJobStatus.PROCESSING;
      job.startedAt = new Date();

      const result = await this.adapter.printLabel(deviceId, payload);

      job.status = PrintJobStatus.COMPLETED;
      job.completedAt = new Date();

      // Emit job completed event
      this.eventEmitter.emit(JobEventType.JOB_COMPLETED, createJobEvent(
        JobEventType.JOB_COMPLETED,
        jobId,
        deviceId,
        PrintJobStatus.COMPLETED
      ));

      return result;

    } catch (error) {
      job.status = PrintJobStatus.FAILED;
      job.completedAt = new Date();
      job.error = error instanceof PrintError
        ? error
        : new PrintError(
            'Print job failed',
            PrintErrorCode.PRINTER_ERROR,
            { cause: error as Error, isRetryable: true }
          );

      // Emit job failed event
      this.eventEmitter.emit(JobEventType.JOB_FAILED, createJobEvent(
        JobEventType.JOB_FAILED,
        jobId,
        deviceId,
        PrintJobStatus.FAILED,
        { error: job.error }
      ));

      throw job.error;
    }
  }

  // ==================== JOB MANAGEMENT ====================

  async getJob(jobId: string): Promise<PrintJob | undefined> {
    return this.jobs.get(jobId);
  }

  async cancelJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new PrintError(
        `Job ${jobId} not found`,
        PrintErrorCode.INTERNAL_ERROR,
        { isRetryable: false }
      );
    }

    if (job.status === PrintJobStatus.COMPLETED || job.status === PrintJobStatus.FAILED) {
      throw new PrintError(
        `Cannot cancel job in ${job.status} status`,
        PrintErrorCode.JOB_CANCELLED,
        { isRetryable: false }
      );
    }

    job.status = PrintJobStatus.CANCELLED;
    job.completedAt = new Date();

    this.eventEmitter.emit(JobEventType.JOB_CANCELLED, createJobEvent(
      JobEventType.JOB_CANCELLED,
      jobId,
      job.deviceId,
      PrintJobStatus.CANCELLED
    ));
  }

  async getActiveJobs(): Promise<PrintJob[]> {
    return Array.from(this.jobs.values()).filter(
      (job) => job.status === PrintJobStatus.PENDING || job.status === PrintJobStatus.PROCESSING
    );
  }

  // ==================== EVENTS ====================

  on(event: string, listener: (event: any) => void): void {
    this.eventEmitter.on(event, listener);
  }

  off(event: string, listener: (event: any) => void): void {
    this.eventEmitter.off(event, listener);
  }

  once(event: string, listener: (event: any) => void): void {
    this.eventEmitter.once(event, listener);
  }

  // ==================== MOCK MODE ====================

  setMockMode(enabled: boolean): void {
    this.useMockMode = enabled;
    if (enabled) {
      if (!this.mockAdapter) {
        this.mockAdapter = new MockAdapter();
      }
      this.adapter = this.mockAdapter;
    }
  }

  isMockMode(): boolean {
    return this.useMockMode;
  }

  getMockAdapter(): IMockAdapter | null {
    return this.mockAdapter;
  }

  // ==================== PRIVATE HELPERS ====================

  private async startDiscovery(): Promise<void> {
    try {
      await this.adapter.startDiscovery();

      // Continuous discovery if interval specified
      if (this.options.discoveryIntervalMs && this.options.discoveryIntervalMs > 0) {
        this.discoveryInterval = setInterval(async () => {
          try {
            await this.discoverPrinters();
          } catch (error) {
            if (this.options.debug) {
              console.error('Discovery error:', error);
            }
          }
        }, this.options.discoveryIntervalMs);
      }
    } catch (error) {
      if (this.options.debug) {
        console.error('Failed to start discovery:', error);
      }
    }
  }

  private wrapAdapterError(error: unknown, message: string): PrintError {
    if (error instanceof PrintError) {
      return error;
    }
    return new PrintError(
      message,
      PrintErrorCode.INTERNAL_ERROR,
      { cause: error as Error, isRetryable: true }
    );
  }
}
