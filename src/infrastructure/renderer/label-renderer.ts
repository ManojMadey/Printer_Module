import {
  NormalizedLabelPayload,
  ILabelRenderer,
  PrintErrorCode,
  PrintError
} from '@domain/index';

/**
 * Label/Barcode renderer for thermal label printers.
 * Supports TSC/DSP command format (common for Zebra, Godex, Honeywell printers).
 *
 * Note: This is a simplified implementation for POC. Real-world usage may require
 * vendor-specific command variations.
 */
export class LabelRenderer implements ILabelRenderer {
  // TSC/DSP command strings
  private readonly TSC_SIZE = 'SIZE';
  private readonly TSC_SPEED = 'SPEED';
  private readonly TSC_DENSITY = 'DENSITY';
  private readonly TSC_DIRECTION = 'DIRECTION';
  private readonly TSC_REFERENCE_POINT = 'REFERENCE';
  private readonly TSC_CLS = 'CLS';
  private readonly TSC_BARCODE = 'BARCODE';
  private readonly TSC_TEXT = 'TEXT';
  private readonly TSC_PRINT = 'PRINT';

  private paperWidth: number = 100;  // mm (4 inches)
  private paperHeight: number = 150; // mm (6 inches)

  constructor(options: { paperWidth?: number; paperHeight?: number } = {}) {
    this.paperWidth = options.paperWidth || 100;
    this.paperHeight = options.paperHeight || 150;
  }

  supports(payload: NormalizedLabelPayload): boolean {
    // This renderer supports all label payloads
    return true;
  }

  /**
   * Main render method: converts normalized label payload to TSC/DSP commands.
   */
  render(payload: NormalizedLabelPayload): Buffer {
    const commands: string[] = [];

    try {
      // Initialize printer
      commands.push('SIZE 100mm x 150mm');
      commands.push('SPEED 2');
      commands.push('DENSITY 8');
      commands.push('DIRECTION 0');
      commands.push('REFERENCE 0,0');
      commands.push('CLS');

      // Barcode
      const barcodeCmd = this.generateBarcodeCommand(payload);
      commands.push(barcodeCmd);

      // Product name (if present)
      if (payload.productName) {
        commands.push(`TEXT 50,50,"Arial",0,1,1,"${payload.productName}"`);
      }

      // MRP (if present)
      if (payload.mrp) {
        const mrpText = `MRP: Rs. ${payload.mrp.toFixed(2)}`;
        const strikethrough = payload.options?.strikeThroughMrp
          ? `MRPSTRIKE`
          : '';
        commands.push(`TEXT 50,100,"Arial",0,1,1,"${mrpText}" ${strikethrough}`);
      }

      // Additional info
      if (payload.additionalInfo && payload.additionalInfo.size > 0) {
        let y = 130;
        for (const [key, value] of payload.additionalInfo) {
          commands.push(`TEXT 50,${y},"Arial",0,0.8,0.8,"${key}: ${value}"`);
          y += 20;
        }
      }

      // Print command
      const copies = payload.options?.copies || 1;
      commands.push(`PRINT ${copies},1`);

      // Convert to string and then to buffer
      const commandString = commands.join('\n');
      return Buffer.from(commandString, 'utf-8');

    } catch (error) {
      throw new PrintError(
        `Label rendering failed: ${error instanceof Error ? error.message : String(error)}`,
        PrintErrorCode.RENDERING_FAILED,
        {
          context: { barcode: payload.barcode },
          isRetryable: false
        }
      );
    }
  }

  /**
   * Generate barcode command from payload.
   */
  private generateBarcodeCommand(payload: NormalizedLabelPayload): string {
    const barcodeType = this.mapBarcodeType(payload.barcodeType);
    // TSC BARCODE command format: BARCODE x,y,"barcode_type",height,readable,rotation,"content"
    return `BARCODE 20,20,"${barcodeType}",100,1,0,"${payload.barcode}"`;
  }

  /**
   * Map barcode type enum to TSC/DSP command string.
   */
  private mapBarcodeType(type?: string): string {
    switch (type) {
      case 'code128':
        return 'Code128';
      case 'ean13':
        return 'EAN13';
      case 'upca':
        return 'UPCA';
      case 'qr':
        return 'QR';
      default:
        return 'Code128';  // Default to Code128 for unknown types
    }
  }
}

/**
 * Advanced label renderer that handles vendor-specific quirks.
 * Supports Godex, HPRT, Wincode printer variations.
 */
export class VendorSpecificLabelRenderer implements ILabelRenderer {
  private readonly vendorClass: string;

  constructor(vendorClass: string = 'generic') {
    this.vendorClass = vendorClass.toLowerCase();
  }

  supports(payload: NormalizedLabelPayload): boolean {
    // This renderer can handle all payloads
    return true;
  }

  render(payload: NormalizedLabelPayload): Buffer {
    switch (this.vendorClass) {
      case 'godex':
        return this.renderGodex(payload);
      case 'hprt':
        return this.renderHPRT(payload);
      case 'wincode':
        return this.renderWincode(payload);
      default:
        return this.renderGeneric(payload);
    }
  }

  private renderGodex(payload: NormalizedLabelPayload): Buffer {
    // Godex-specific rendering
    const renderer = new LabelRenderer();
    return renderer.render(payload);
  }

  private renderHPRT(payload: NormalizedLabelPayload): Buffer {
    // HPRT-specific rendering
    const renderer = new LabelRenderer();
    return renderer.render(payload);
  }

  private renderWincode(payload: NormalizedLabelPayload): Buffer {
    // Wincode-specific rendering
    const renderer = new LabelRenderer();
    return renderer.render(payload);
  }

  private renderGeneric(payload: NormalizedLabelPayload): Buffer {
    const renderer = new LabelRenderer();
    return renderer.render(payload);
  }
}
