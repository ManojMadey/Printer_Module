import { PrinterDevice } from '../models/printer';
import { PrinterCapability } from '../models/capability';
import { PrinterStatus } from '../models/status';
import { NormalizedReceiptPayload } from '../models/receipt';
import { NormalizedLabelPayload } from '../models/label';
import { PrintJobResult } from '../models/result';

/**
 * Interface that Android and Windows native adapters must implement.
 * Apps do NOT interact with this; PrinterService delegates to it.
 */
export interface IPrinterAdapter {
  // ==================== DISCOVERY ====================

  /**
   * Scan for connected/available printers.
   *
   * @returns List of discovered devices
   */
  discoverPrinters(): Promise<PrinterDevice[]>;

  /**
   * Start continuous discovery.
   * Emits DEVICE_FOUND / DEVICE_LOST events.
   */
  startDiscovery(): Promise<void>;

  /**
   * Stop continuous discovery.
   */
  stopDiscovery(): Promise<void>;

  // ==================== CONNECTION ====================

  /**
   * Connect to a device.
   * May involve permission requests (platform-specific).
   */
  connect(device: PrinterDevice): Promise<void>;

  /**
   * Disconnect from device.
   */
  disconnect(deviceId: string): Promise<void>;

  // ==================== STATUS & CAPABILITIES ====================

  /**
   * Query current status.
   */
  getStatus(deviceId: string): Promise<PrinterStatus>;

  /**
   * Query device capabilities.
   */
  getCapabilities(deviceId: string): Promise<PrinterCapability>;

  // ==================== PRINTING ====================

  /**
   * Execute receipt print job.
   * Implementation must render and send to hardware.
   */
  printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload
  ): Promise<PrintJobResult>;

  /**
   * Execute label print job.
   */
  printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload
  ): Promise<PrintJobResult>;

  // ==================== EVENTS ====================

  /**
   * Subscribe to events.
   */
  on(event: string, callback: (event: any) => void): void;

  /**
   * Unsubscribe from events.
   */
  off(event: string, callback: (event: any) => void): void;
}

/**
 * Mock adapter for unit and integration testing without real hardware.
 */
export interface IMockAdapter extends IPrinterAdapter {
  /**
   * Simulate finding a printer.
   */
  simulatePrinterFound(device: PrinterDevice): void;

  /**
   * Simulate printer being disconnected.
   */
  simulatePrinterLost(deviceId: string): void;

  /**
   * Simulate printer status change.
   */
  simulateStatusChange(deviceId: string, status: Partial<PrinterStatus>): void;

  /**
   * Get all simulated printers.
   */
  getSimulatedPrinters(): PrinterDevice[];

  /**
   * Get print history for verification in tests.
   */
  getPrintHistory(): PrintJobResult[];

  /**
   * Clear print history.
   */
  clearPrintHistory(): void;

  /**
   * Configure print behavior (fail, succeed, timeout, etc.)
   */
  configureNextPrintBehavior(behavior: PrintBehavior): void;
}

export interface PrintBehavior {
  success: boolean;
  delayMs?: number;
  errorCode?: string;
  deviceResponse?: Buffer;
}
