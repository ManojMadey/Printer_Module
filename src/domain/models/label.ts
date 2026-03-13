/**
 * Print options for label printing.
 */
export interface LabelPrintOptions {
  /** Number of copies */
  copies?: number;

  /** Print as sample (no cut) */
  printSample?: boolean;

  /** Strike-through MRP (show both original and marked price) */
  strikeThroughMrp?: boolean;
}

/**
 * Universal format for barcode/label printing.
 */
export interface NormalizedLabelPayload {
  /** Barcode/product code to encode */
  barcode: string;

  /** Type of barcode to generate */
  barcodeType?: 'code128' | 'ean13' | 'upca' | 'qr';

  /** Maximum Retail Price (printed on label) */
  mrp?: number;

  /** Product name / description */
  productName?: string;

  /** Additional text fields to print */
  additionalInfo?: Map<string, string>;

  /** Print-specific options */
  options?: LabelPrintOptions;

  /** Extension hook for app-specific label data */
  extensions?: {
    /** Retail-specific label fields */
    retailData?: {
      batchNumber?: string;
      expiryDate?: Date;
      hsnCode?: string;
    };

    /** Custom barcode rendering options */
    barcodeOptions?: {
      width?: number;
      height?: number;
      scale?: number;
    };

    /** Metadata */
    metadata?: Record<string, unknown>;
  };
}

/**
 * Validate a normalized label payload.
 * Throws on validation errors.
 */
export function validateLabelPayload(payload: NormalizedLabelPayload): void {
  if (!payload.barcode || payload.barcode.trim() === '') {
    throw new Error('Label must have barcode content');
  }

  if (payload.mrp !== undefined && payload.mrp < 0) {
    throw new Error('MRP must be non-negative');
  }

  if (
    payload.barcodeType &&
    !['code128', 'ean13', 'upca', 'qr'].includes(payload.barcodeType)
  ) {
    throw new Error('Invalid barcode type');
  }
}
