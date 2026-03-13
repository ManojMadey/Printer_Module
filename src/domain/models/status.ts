import { PrintErrorCode } from './error';

/**
 * Current state of the printer (online/offline, paper status, etc.)
 */
export interface PrinterStatus {
  /** Is printer currently online and ready? */
  online: boolean;

  /** Is paper loaded and available? */
  paperAvailable: boolean;

  /** Is cover open? */
  coverOpen: boolean;

  /** Timestamp of last status check */
  lastStatusAt: Date;

  /** Human-readable status message */
  message?: string;

  /** Error code if offline or degraded */
  errorCode?: PrintErrorCode;

  /** Temperature warning (thermal printers) */
  temperatureWarning?: boolean;

  /** Queue depth (pending jobs) */
  queueDepth: number;
}

/**
 * Create default status for a connected printer.
 */
export function createDefaultStatus(): PrinterStatus {
  return {
    online: true,
    paperAvailable: true,
    coverOpen: false,
    lastStatusAt: new Date(),
    message: 'Ready',
    queueDepth: 0
  };
}

/**
 * Create status for an offline printer.
 */
export function createOfflineStatus(reason?: string): PrinterStatus {
  return {
    online: false,
    paperAvailable: false,
    coverOpen: false,
    lastStatusAt: new Date(),
    message: reason || 'Printer offline',
    errorCode: PrintErrorCode.PRINTER_OFFLINE,
    queueDepth: 0
  };
}

/**
 * Create status for out-of-paper condition.
 */
export function createOutOfPaperStatus(): PrinterStatus {
  return {
    online: false,
    paperAvailable: false,
    coverOpen: false,
    lastStatusAt: new Date(),
    message: 'Out of paper',
    errorCode: PrintErrorCode.OUT_OF_PAPER,
    queueDepth: 0
  };
}
