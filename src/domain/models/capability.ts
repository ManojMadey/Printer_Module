/**
 * Features that a printer may support.
 */
export enum PrinterFeature {
  CASH_DRAWER = 'cash_drawer',
  PAPER_CUT = 'paper_cut',
  IMAGE_PRINTING = 'image_printing',
  BARCODE_PRINTING = 'barcode_printing',
  QR_CODE_PRINTING = 'qr_code',
  BITMAP_PRINTING = 'bitmap_printing'
}

/**
 * Describes what a printer can and cannot do.
 * Used to determine if a print job is compatible with a device.
 */
export interface PrinterCapability {
  /** This printer can print receipts */
  supportsReceipt: boolean;

  /** This printer can print labels */
  supportsLabel: boolean;

  /** Paper width in millimeters (typically 80mm for 3-inch) */
  paperWidthMm: number;

  /** Maximum line width in characters (depends on font and DPI) */
  maxLineWidth: number;

  /** Supports ESC/POS paper cut command */
  supportsPaperCut: boolean;

  /** Supports cash drawer open command */
  supportsCashDrawer: boolean;

  /** Supports image/logo printing */
  supportsImage: boolean;

  /** Supports barcode printing (1D) */
  supportsBarcode: boolean;

  /** Supports 2D codes (QR, etc.) */
  supportsQrCode: boolean;

  /** Maximum image width in pixels (if supportsImage) */
  maxImageWidth?: number;

  /** Printer DPI (180 or 200 for thermal printers) */
  dpi: number;

  /** List of supported advanced features */
  features: PrinterFeature[];

  /** Supported receipt widths (in characters) */
  supportedLineWidths: number[];

  /** Vendor-specific device class (for driver selection) */
  vendorClass?: string;
}

/**
 * Create default capability for a 3-inch thermal receipt printer.
 */
export function createDefaultReceiptCapability(): PrinterCapability {
  return {
    supportsReceipt: true,
    supportsLabel: false,
    paperWidthMm: 80,
    maxLineWidth: 48,  // 3-inch at 200 DPI
    supportsPaperCut: true,
    supportsCashDrawer: true,
    supportsImage: true,
    supportsBarcode: true,
    supportsQrCode: true,
    maxImageWidth: 384,  // 48 characters * 8 pixels
    dpi: 200,
    features: [
      PrinterFeature.CASH_DRAWER,
      PrinterFeature.PAPER_CUT,
      PrinterFeature.BARCODE_PRINTING,
      PrinterFeature.QR_CODE_PRINTING,
      PrinterFeature.IMAGE_PRINTING
    ],
    supportedLineWidths: [48]
  };
}

/**
 * Create default capability for a thermal label printer.
 */
export function createDefaultLabelCapability(): PrinterCapability {
  return {
    supportsReceipt: false,
    supportsLabel: true,
    paperWidthMm: 100,
    maxLineWidth: 32,
    supportsPaperCut: false,
    supportsCashDrawer: false,
    supportsImage: false,
    supportsBarcode: true,
    supportsQrCode: true,
    dpi: 200,
    features: [PrinterFeature.BARCODE_PRINTING, PrinterFeature.QR_CODE_PRINTING],
    supportedLineWidths: [32]
  };
}

/**
 * Create capability for a printer that supports both receipt and label.
 */
export function createDualModeCapability(): PrinterCapability {
  return {
    supportsReceipt: true,
    supportsLabel: true,
    paperWidthMm: 80,
    maxLineWidth: 48,
    supportsPaperCut: true,
    supportsCashDrawer: true,
    supportsImage: true,
    supportsBarcode: true,
    supportsQrCode: true,
    maxImageWidth: 384,
    dpi: 200,
    features: [
      PrinterFeature.CASH_DRAWER,
      PrinterFeature.PAPER_CUT,
      PrinterFeature.IMAGE_PRINTING,
      PrinterFeature.BARCODE_PRINTING,
      PrinterFeature.QR_CODE_PRINTING,
      PrinterFeature.BITMAP_PRINTING
    ],
    supportedLineWidths: [48, 32]
  };
}
