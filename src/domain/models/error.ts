/**
 * Standardized error codes for the printer module.
 */
export enum PrintErrorCode {
  // Device discovery errors
  DEVICE_NOT_FOUND = 'DEVICE_NOT_FOUND',
  DEVICE_NOT_CONNECTED = 'DEVICE_NOT_CONNECTED',
  MULTIPLE_DEVICES_FOUND = 'MULTIPLE_DEVICES_FOUND',

  // Permission & access errors
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  PERMISSION_TIMEOUT = 'PERMISSION_TIMEOUT',
  USB_PERMISSION_DENIED = 'USB_PERMISSION_DENIED',

  // Transport & communication errors
  TRANSPORT_ERROR = 'TRANSPORT_ERROR',
  COMMUNICATION_TIMEOUT = 'COMMUNICATION_TIMEOUT',
  CONNECTION_LOST = 'CONNECTION_LOST',

  // Payload & validation errors
  INVALID_PAYLOAD = 'INVALID_PAYLOAD',
  PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_BARCODE_TYPE = 'UNSUPPORTED_BARCODE_TYPE',

  // Rendering errors
  RENDERING_FAILED = 'RENDERING_FAILED',
  IMAGE_ENCODING_FAILED = 'IMAGE_ENCODING_FAILED',
  BARCODE_GENERATION_FAILED = 'BARCODE_GENERATION_FAILED',

  // Job execution errors
  JOB_CANCELLED = 'JOB_CANCELLED',
  JOB_TIMEOUT = 'JOB_TIMEOUT',
  MAX_RETRIES_EXCEEDED = 'MAX_RETRIES_EXCEEDED',

  // Hardware/printer errors
  PRINTER_OFFLINE = 'PRINTER_OFFLINE',
  OUT_OF_PAPER = 'OUT_OF_PAPER',
  COVER_OPEN = 'COVER_OPEN',
  HEAD_OVERTEMP = 'HEAD_OVERTEMP',
  PRINTER_ERROR = 'PRINTER_ERROR',

  // Capability errors
  CAPABILITY_NOT_SUPPORTED = 'CAPABILITY_NOT_SUPPORTED',
  PRINT_TYPE_NOT_SUPPORTED = 'PRINT_TYPE_NOT_SUPPORTED',

  // Internal errors
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  NOT_IMPLEMENTED = 'NOT_IMPLEMENTED'
}

/**
 * Standard error thrown by the printer module.
 */
export class PrintError extends Error {
  code: PrintErrorCode;
  statusCode?: number;
  context: Map<string, unknown>;
  cause?: Error;
  isRetryable: boolean;
  timestamp: Date;

  constructor(
    message: string,
    code: PrintErrorCode,
    options: {
      statusCode?: number;
      context?: Record<string, unknown>;
      cause?: Error;
      isRetryable?: boolean;
    } = {}
  ) {
    super(message);
    this.name = 'PrintError';
    this.code = code;
    this.statusCode = options.statusCode;
    this.context = new Map(Object.entries(options.context || {}));
    this.cause = options.cause;
    this.isRetryable = options.isRetryable ?? false;
    this.timestamp = new Date();

    // Maintain proper prototype chain
    Object.setPrototypeOf(this, PrintError.prototype);
  }

  /**
   * Convert error to JSON for logging/serialization.
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      context: Object.fromEntries(this.context),
      isRetryable: this.isRetryable,
      timestamp: this.timestamp.toISOString(),
      stack: this.stack
    };
  }
}

/**
 * Helper function to check if an error is retryable.
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof PrintError) {
    return error.isRetryable;
  }
  return false;
}

/**
 * Common retryable error codes.
 */
export const RETRYABLE_CODES = new Set<PrintErrorCode>([
  PrintErrorCode.COMMUNICATION_TIMEOUT,
  PrintErrorCode.CONNECTION_LOST,
  PrintErrorCode.TRANSPORT_ERROR,
  PrintErrorCode.DEVICE_NOT_CONNECTED
]);

/**
 * Create a retryable error.
 */
export function createRetryableError(
  message: string,
  code: PrintErrorCode,
  context?: Record<string, unknown>
): PrintError {
  return new PrintError(message, code, {
    context,
    isRetryable: RETRYABLE_CODES.has(code)
  });
}
