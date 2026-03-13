import { v4 as uuidv4 } from 'uuid';
import {
  IMockAdapter,
  PrinterDevice,
  PrinterCapability,
  PrinterStatus,
  NormalizedReceiptPayload,
  NormalizedLabelPayload,
  PrintJobResult,
  PrintJobResultBuilder,
  TransportType,
  PrintErrorCode,
  PrintError,
  createDefaultReceiptCapability,
  createDefaultStatus,
  PrinterDeviceBuilder,
  PrintBehavior,
  DeviceEvent,
  DeviceEventType,
  createDeviceEvent,
  JobEvent,
  JobEventType,
  createJobEvent,
  PrintJobStatus
} from '@domain/index';
import { EventEmitter } from 'events';

/**
 * Mock adapter for testing without physical printers.
 * Simulates printer discovery, connection, and printing.
 * Can be configured to simulate various error conditions.
 */
export class MockAdapter implements IMockAdapter {
  private simulatedPrinters: Map<string, PrinterDevice> = new Map();
  private connectedDeviceId?: string;
  private printHistory: PrintJobResult[] = [];
  private nextBehavior: PrintBehavior = { success: true };
  private eventEmitter = new EventEmitter();

  constructor() {
    // Add a default mock printer
    this.addDefaultMockPrinter();
  }

  /**
   * Add a default mock printer for testing.
   */
  private addDefaultMockPrinter(): void {
    const defaultPrinter = new PrinterDeviceBuilder()
      .setId('mock-printer-default-1')
      .setName('Mock Thermal Printer 3"')
      .setVendorId(0x0000)
      .setProductId(0x0000)
      .setTransport(TransportType.USB)
      .setCapabilities(createDefaultReceiptCapability())
      .setStatus(createDefaultStatus())
      .setConnected(false)
      .setManufacturer('Mock Manufacturer')
      .setModel('Mock Model XYZ')
      .build();

    this.simulatedPrinters.set(defaultPrinter.id, defaultPrinter);
  }

  // ==================== DISCOVERY ====================

  async discoverPrinters(): Promise<PrinterDevice[]> {
    return Array.from(this.simulatedPrinters.values());
  }

  async startDiscovery(): Promise<void> {
    // Emit discovery event immediately
    for (const printer of this.simulatedPrinters.values()) {
      this.eventEmitter.emit('device:found', createDeviceEvent(
        DeviceEventType.DEVICE_FOUND,
        printer
      ));
    }
  }

  async stopDiscovery(): Promise<void> {
    // No-op for mock
  }

  // ==================== CONNECTION ====================

  async connect(device: PrinterDevice): Promise<void> {
    const existing = this.simulatedPrinters.get(device.id);
    if (!existing) {
      throw new PrintError(
        `Device ${device.id} not found`,
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: false }
      );
    }

    // Update connected status
    existing.isConnected = true;
    existing.lastConnectedAt = new Date();
    this.connectedDeviceId = device.id;

    // Emit event
    this.eventEmitter.emit('device:connected', createDeviceEvent(
      DeviceEventType.DEVICE_CONNECTED,
      existing
    ));
  }

  async disconnect(deviceId: string): Promise<void> {
    const device = this.simulatedPrinters.get(deviceId);
    if (device) {
      device.isConnected = false;
      if (this.connectedDeviceId === deviceId) {
        this.connectedDeviceId = undefined;
      }

      this.eventEmitter.emit('device:disconnected', createDeviceEvent(
        DeviceEventType.DEVICE_DISCONNECTED,
        device
      ));
    }
  }

  // ==================== STATUS & CAPABILITIES ====================

  async getStatus(deviceId: string): Promise<PrinterStatus> {
    const device = this.simulatedPrinters.get(deviceId);
    if (!device) {
      throw new PrintError(
        `Device ${deviceId} not found`,
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: false }
      );
    }
    return device.status;
  }

  async getCapabilities(deviceId: string): Promise<PrinterCapability> {
    const device = this.simulatedPrinters.get(deviceId);
    if (!device) {
      throw new PrintError(
        `Device ${deviceId} not found`,
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: false }
      );
    }
    return device.capabilities;
  }

  // ==================== PRINTING ====================

  async printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload
  ): Promise<PrintJobResult> {
    const device = this.simulatedPrinters.get(deviceId);
    if (!device) {
      throw new PrintError(
        `Device ${deviceId} not found`,
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: false }
      );
    }

    if (!device.isConnected) {
      throw new PrintError(
        `Device ${deviceId} is not connected`,
        PrintErrorCode.DEVICE_NOT_CONNECTED,
        { isRetryable: true }
      );
    }

    // Simulate print delay
    if (this.nextBehavior.delayMs) {
      await this.sleep(this.nextBehavior.delayMs);
    }

    // Check if we should fail this print
    if (!this.nextBehavior.success) {
      const error = new PrintError(
        'Mock print failure',
        this.nextBehavior.errorCode as PrintErrorCode || PrintErrorCode.PRINTER_ERROR,
        { isRetryable: true }
      );

      const result = new PrintJobResultBuilder()
        .setJobId(uuidv4())
        .setDeviceId(deviceId)
        .setSuccess(false)
        .setError(error)
        .setDurationMs(this.nextBehavior.delayMs || 100)
        .setCopiesPrinted(0)
        .build();

      this.printHistory.push(result);
      this.resetBehavior();

      throw error;
    }

    // Simulate successful print
    const copies = 1;  // Mock always prints 1 copy for simplicity
    const result = new PrintJobResultBuilder()
      .setJobId(uuidv4())
      .setDeviceId(deviceId)
      .setSuccess(true)
      .setCopiesPrinted(copies)
      .setDurationMs(this.nextBehavior.delayMs || 100)
      .setDeviceResponse(this.nextBehavior.deviceResponse || Buffer.from('OK'))
      .build();

    this.printHistory.push(result);
    this.resetBehavior();

    return result;
  }

  async printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload
  ): Promise<PrintJobResult> {
    const device = this.simulatedPrinters.get(deviceId);
    if (!device) {
      throw new PrintError(
        `Device ${deviceId} not found`,
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: false }
      );
    }

    if (!device.isConnected) {
      throw new PrintError(
        `Device ${deviceId} is not connected`,
        PrintErrorCode.DEVICE_NOT_CONNECTED,
        { isRetryable: true }
      );
    }

    // Simulate print delay
    if (this.nextBehavior.delayMs) {
      await this.sleep(this.nextBehavior.delayMs);
    }

    // Check if we should fail this print
    if (!this.nextBehavior.success) {
      const error = new PrintError(
        'Mock print failure',
        this.nextBehavior.errorCode as PrintErrorCode || PrintErrorCode.PRINTER_ERROR,
        { isRetryable: true }
      );

      const result = new PrintJobResultBuilder()
        .setJobId(uuidv4())
        .setDeviceId(deviceId)
        .setSuccess(false)
        .setError(error)
        .setDurationMs(this.nextBehavior.delayMs || 100)
        .setCopiesPrinted(0)
        .build();

      this.printHistory.push(result);
      this.resetBehavior();

      throw error;
    }

    // Simulate successful print
    const copies = payload.options?.copies || 1;
    const result = new PrintJobResultBuilder()
      .setJobId(uuidv4())
      .setDeviceId(deviceId)
      .setSuccess(true)
      .setCopiesPrinted(copies)
      .setDurationMs(this.nextBehavior.delayMs || 100)
      .setDeviceResponse(this.nextBehavior.deviceResponse || Buffer.from('OK'))
      .build();

    this.printHistory.push(result);
    this.resetBehavior();

    return result;
  }

  // ==================== EVENTS ====================

  on(event: string, callback: (event: any) => void): void {
    this.eventEmitter.on(event, callback);
  }

  off(event: string, callback: (event: any) => void): void {
    this.eventEmitter.off(event, callback);
  }

  // ==================== MOCK-SPECIFIC METHODS ====================

  simulatePrinterFound(device: PrinterDevice): void {
    this.simulatedPrinters.set(device.id, device);
    this.eventEmitter.emit('device:found', createDeviceEvent(
      DeviceEventType.DEVICE_FOUND,
      device
    ));
  }

  simulatePrinterLost(deviceId: string): void {
    const device = this.simulatedPrinters.get(deviceId);
    if (device) {
      device.isConnected = false;
      this.simulatedPrinters.delete(deviceId);

      this.eventEmitter.emit('device:lost', createDeviceEvent(
        DeviceEventType.DEVICE_LOST,
        device
      ));

      if (this.connectedDeviceId === deviceId) {
        this.connectedDeviceId = undefined;
      }
    }
  }

  simulateStatusChange(deviceId: string, statusUpdate: Partial<PrinterStatus>): void {
    const device = this.simulatedPrinters.get(deviceId);
    if (device) {
      device.status = { ...device.status, ...statusUpdate };

      this.eventEmitter.emit('device:status_changed', createDeviceEvent(
        DeviceEventType.DEVICE_STATUS_CHANGED,
        device
      ));
    }
  }

  getSimulatedPrinters(): PrinterDevice[] {
    return Array.from(this.simulatedPrinters.values());
  }

  getPrintHistory(): PrintJobResult[] {
    return [...this.printHistory];
  }

  clearPrintHistory(): void {
    this.printHistory = [];
  }

  configureNextPrintBehavior(behavior: PrintBehavior): void {
    this.nextBehavior = behavior;
  }

  // ==================== HELPER METHODS ====================

  private resetBehavior(): void {
    this.nextBehavior = { success: true };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
