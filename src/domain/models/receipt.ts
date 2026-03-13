/**
 * A line in the receipt body.
 */
export interface ReceiptSection {
  /** Content type */
  type: 'text' | 'line' | 'barcode' | 'qr' | 'image';

  /** Text or binary content */
  content: string | Buffer;

  /** Alignment within paper width */
  alignment?: 'left' | 'center' | 'right';

  /** Font size for text sections */
  fontSize?: 'small' | 'normal' | 'large';

  /** Bold text (for text sections) */
  bold?: boolean;

  /** Width in characters (text sections) or pixels (image sections) */
  width?: number;

  /** For barcode/QR: type of barcode */
  barcodeType?: 'code128' | 'ean13' | 'upca' | 'qr';

  /** For image sections: image format */
  imageFormat?: 'bitmap' | 'png' | 'jpg';

  /** Line character for 'line' type (defaults to '-') */
  lineCharacter?: string;

  /** For advanced: raw ESC/POS command bytes */
  rawEscPos?: number[];
}

/**
 * Single itemized row in receipt.
 */
export interface ReceiptItemRow {
  /** Item name / description */
  name: string;

  /** Item quantity */
  quantity: number;

  /** Price per unit */
  unitPrice: number;

  /** Total price for this line (quantity * unitPrice) */
  totalPrice: number;

  /** Optional item code / SKU */
  itemCode?: string;

  /** Optional batch / lot info (Retail) */
  batchInfo?: string;

  /** Optional HSN code (Retail) */
  hsnCode?: string;

  /** Optional tax percentage for this item */
  taxPercent?: number;

  /** Optional discount amount */
  discount?: number;

  /** Text alignment */
  alignment?: 'left' | 'center' | 'right';
}

/**
 * Totals section of receipt.
 */
export interface ReceiptTotalsSection {
  /** Subtotal before discounts and tax */
  subtotal: number;

  /** List of applied discounts */
  discounts?: Array<{
    name: string;
    amount: number;
  }>;

  /** List of applied taxes */
  taxes?: Array<{
    name: string;          // e.g., "CGST", "SGST", "VAT"
    percent?: number;
    amount: number;
  }>;

  /** Round-off adjustment (Dino) */
  roundOff?: number;

  /** Final total after all adjustments */
  total: number;

  /** Optional message (e.g., "You have saved Rs. 100") */
  message?: string;
}

export interface ReceiptPrintOptions {
  /** Number of copies */
  copies?: number;

  /** Open cash drawer after printing */
  openCashDrawer?: boolean;

  /** Cut paper after printing */
  cutPaper?: boolean;

  /** For KOT: don't finalize (Dino) */
  skipFinal?: boolean;

  /** Suppress footer (for pre-bills) */
  suppressFooter?: boolean;
}

/**
 * Universal receipt format that both Retail and Dino mappers produce.
 * NOT app-specific; supports extension for future needs.
 */
export interface NormalizedReceiptPayload {
  /** Header section (shop name, address, etc.) */
  header: ReceiptSection[];

  /** Itemized billing section */
  items: ReceiptItemRow[];

  /** Totals and tax breakdown */
  totals: ReceiptTotalsSection;

  /** Optional footer section */
  footer?: ReceiptSection[];

  /** Print behavior options */
  options?: ReceiptPrintOptions;

  /** Extension hook for app-specific content (Dino KOT fields, etc.) */
  extensions?: {
    /** KOT-specific fields (Dino only) */
    kotData?: {
      tableNumber?: string | number;
      guestCount?: number;
      tokenNumber?: string;
      printType?: 'kot' | 'final_bill' | 'token';
    };

    /** Invoice-specific fields (Retail only) */
    invoiceData?: {
      invoiceNumber?: string;
      invoiceDate?: Date;
      refundNumber?: string;
    };

    /** Custom sections (logo, images, QR codes, etc.) */
    customSections?: ReceiptSection[];

    /** App-specific metadata */
    metadata?: Record<string, unknown>;
  };
}

/**
 * Validate a normalized receipt payload.
 * Throws on validation errors.
 */
export function validateReceiptPayload(payload: NormalizedReceiptPayload): void {
  if (!payload.header || payload.header.length === 0) {
    throw new Error('Receipt must have a header');
  }

  if (!payload.items || !Array.isArray(payload.items)) {
    throw new Error('Receipt must have items array');
  }

  if (!payload.totals) {
    throw new Error('Receipt must have totals section');
  }

  if (isNaN(payload.totals.total) || payload.totals.total < 0) {
    throw new Error('Total amount must be a non-negative number');
  }

  for (const item of payload.items) {
    if (item.quantity < 0 || item.unitPrice < 0) {
      throw new Error('Quantity and price must be non-negative');
    }
  }

  // Validate extensions if present
  if (payload.extensions?.customSections) {
    for (const section of payload.extensions.customSections) {
      if (!section.type) {
        throw new Error('Custom section must have a type');
      }
    }
  }
}
