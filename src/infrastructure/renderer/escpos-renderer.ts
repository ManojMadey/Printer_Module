import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
  IReceiptRenderer
} from '@domain/index';

/**
 * ESC/POS thermal printer command renderer.
 * Generates ESC/POS byte commands from normalized receipt payloads.
 * Compatible with standard thermal printers (Epson, Star, etc.)
 */
export class EscPosRenderer implements IReceiptRenderer {
  // ESC/POS command constants
  private readonly ESC = 0x1b;
  private readonly GS = 0x1d;
  private readonly LF = 0x0a;
  private readonly CR = 0x0d;

  // Standard commands
  private readonly ESC_RESET = [this.ESC, 0x40];  // ESC @
  private readonly ESC_ALIGN_LEFT = [this.ESC, 0x61, 0x00];  // ESC a 0
  private readonly ESC_ALIGN_CENTER = [this.ESC, 0x61, 0x01];  // ESC a 1
  private readonly ESC_ALIGN_RIGHT = [this.ESC, 0x61, 0x02];  // ESC a 2
  private readonly PAPER_CUT = [this.GS, 0x56, 0x42, 0x00];  // GS V B 0
  private readonly CASH_DRAWER_OPEN = [this.ESC, 0x70, 0x00, 0x40, 0x50];  // ESC p 0 64 80

  // Character width per DPI (for text justification)
  private readonly CHAR_WIDTH_200DPI = 6;  // pixels
  private readonly CHAR_WIDTH_180DPI = 6;

  private dpi: number = 200;
  private maxLineWidth: number = 48;

  constructor(options: { dpi?: number; maxLineWidth?: number } = {}) {
    this.dpi = options.dpi || 200;
    this.maxLineWidth = options.maxLineWidth || 48;
  }

  supports(payload: NormalizedReceiptPayload): boolean {
    // This renderer supports all standard receipt payloads
    return true;
  }

  /**
   * Main render method: converts normalized receipt to ESC/POS bytes.
   */
  render(payload: NormalizedReceiptPayload): Buffer {
    const commands: number[] = [];

    // 1. Reset printer to default state
    commands.push(...this.ESC_RESET);

    // 2. Render header
    for (const section of payload.header) {
      commands.push(...this.renderSection(section));
    }

    // 3. Render items
    commands.push(...this.ESC_ALIGN_LEFT);
    for (const item of payload.items) {
      commands.push(...this.renderItem(item));
    }

    // 4. Render totals
    commands.push(...this.renderTotals(payload.totals));

    // 5. Render footer (if present)
    if (payload.footer && !payload.options?.suppressFooter) {
      for (const section of payload.footer) {
        commands.push(...this.renderSection(section));
      }
    }

    // 6. Handle print options
    if (payload.options) {
      if (payload.options.cutPaper) {
        commands.push(...this.PAPER_CUT);
        commands.push(0x0a);  // Line feed after cut
      }

      if (payload.options.openCashDrawer) {
        commands.push(...this.CASH_DRAWER_OPEN);
      }
    }

    return Buffer.from(commands);
  }

  /**
   * Render a single section (header, footer, custom).
   */
  private renderSection(section: ReceiptSection): number[] {
    const commands: number[] = [];

    if (section.rawEscPos) {
      return section.rawEscPos;
    }

    // Set alignment
    if (section.alignment === 'center') {
      commands.push(...this.ESC_ALIGN_CENTER);
    } else if (section.alignment === 'right') {
      commands.push(...this.ESC_ALIGN_RIGHT);
    } else {
      commands.push(...this.ESC_ALIGN_LEFT);
    }

    // Set font size
    if (section.fontSize === 'large') {
      commands.push(this.ESC, 0x21, 0x30);  // ESC ! 0x30 (2x height + width)
    } else if (section.fontSize === 'small') {
      commands.push(this.ESC, 0x21, 0x00);  // ESC ! 0x00 (normal)
    }

    // Set bold
    if (section.bold) {
      commands.push(this.ESC, 0x45, 0x01);  // ESC E 1 (bold on)
    }

    switch (section.type) {
      case 'text':
        commands.push(...this.renderTextSection(section));
        break;
      case 'line':
        commands.push(...this.renderLineSection(section));
        break;
      case 'barcode':
        commands.push(...this.renderBarcodeSection(section));
        break;
      case 'qr':
        commands.push(...this.renderQrSection(section));
        break;
      case 'image':
        commands.push(...this.renderImageSection(section));
        break;
    }

    // Reset formatting
    if (section.bold) {
      commands.push(this.ESC, 0x45, 0x00);  // ESC E 0 (bold off)
    }
    if (section.fontSize === 'large') {
      commands.push(this.ESC, 0x21, 0x00);  // Reset font
    }

    // Line feed after section
    commands.push(this.LF);

    return commands;
  }

  /**
   * Render text content.
   */
  private renderTextSection(section: ReceiptSection): number[] {
    const commands: number[] = [];
    const text = typeof section.content === 'string' ? section.content : '';

    if (section.alignment === 'center') {
      const padding = Math.max(0, Math.floor((this.maxLineWidth - text.length) / 2));
      const paddedText = ' '.repeat(padding) + text;
      commands.push(...this.encodeText(paddedText));
    } else {
      commands.push(...this.encodeText(text));
    }

    return commands;
  }

  /**
   * Render a line (separator).
   */
  private renderLineSection(section: ReceiptSection): number[] {
    const commands: number[] = [];
    const lineChar = section.lineCharacter || '-';
    const line = lineChar.repeat(this.maxLineWidth);
    commands.push(...this.encodeText(line));
    return commands;
  }

  /**
   * Render barcode (1D code).
   * For now, just encode as text. Actual barcode rendering would require
   * barcode image encoding or native barcode commands.
   */
  private renderBarcodeSection(section: ReceiptSection): number[] {
    const commands: number[] = [];
    // TODO: Implement actual barcode rendering with HRI (Human Readable Interpretation)
    // For POC, render as text with ASC marker
    const barcode = typeof section.content === 'string' ? section.content : '';
    commands.push(...this.encodeText(`*${barcode}*`));
    return commands;
  }

  /**
   * Render QR code.
   * Requires ESC/POS QR code command or image encoding.
   */
  private renderQrSection(section: ReceiptSection): number[] {
    const commands: number[] = [];
    // TODO: Implement actual QR code rendering
    // For POC, render as text marker
    const content = typeof section.content === 'string' ? section.content : '';
    commands.push(...this.encodeText(`[QR: ${content}]`));
    return commands;
  }

  /**
   * Render image (logo, bitmap).
   * Requires image-to-ESC/POS bitmap conversion.
   */
  private renderImageSection(section: ReceiptSection): number[] {
    const commands: number[] = [];
    // TODO: Implement actual image rendering
    // For POC, render as text placeholder
    commands.push(...this.encodeText('[IMAGE]'));
    return commands;
  }

  /**
   * Render a line item (from receipt items list).
   */
  private renderItem(item: ReceiptItemRow): number[] {
    const commands: number[] = [];

    commands.push(...this.ESC_ALIGN_LEFT);

    // Format: "NAME                    RATE  QTY  TOTAL"
    // Example: "Product A                   100 x2  200"

    const ratePart = `${item.unitPrice.toFixed(2)}`;
    const qtyPart = `x${item.quantity}`;
    const totalPart = `${item.totalPrice.toFixed(2)}`;

    // Calculate available space for name
    const suffixLen = ratePart.length + 1 + qtyPart.length + 1 + totalPart.length;
    const nameLen = Math.max(1, this.maxLineWidth - suffixLen - 3);  // -3 for spacing

    const name = item.name.substring(0, nameLen).padEnd(nameLen);
    const line = name + ratePart.padStart(8) + ' ' + qtyPart.padStart(4) + ' ' + totalPart.padStart(8);

    commands.push(...this.encodeText(line.substring(0, this.maxLineWidth)));

    // If there's batch info, HSN code, etc., render on next line
    if (item.batchInfo || item.hsnCode) {
      const infoLine = (item.hsnCode ? `HSN: ${item.hsnCode}` : '') +
                       (item.batchInfo ? ` Batch: ${item.batchInfo}` : '');
      if (infoLine.length > 0) {
        commands.push(this.LF);
        commands.push(...this.encodeText(infoLine.substring(0, this.maxLineWidth)));
      }
    }

    commands.push(this.LF);

    return commands;
  }

  /**
   * Render totals section (subtotal, taxes, discounts, final total).
   */
  private renderTotals(totals: ReceiptTotalsSection): number[] {
    const commands: number[] = [];

    commands.push(...this.ESC_ALIGN_LEFT);

    // Subtotal
    const subtotalLine = `Subtotal${' '.repeat(this.maxLineWidth - 10 - totals.subtotal.toString().length)}${totals.subtotal.toFixed(2)}`;
    commands.push(...this.encodeText(subtotalLine.substring(0, this.maxLineWidth)));
    commands.push(this.LF);

    // Discounts
    if (totals.discounts && totals.discounts.length > 0) {
      for (const discount of totals.discounts) {
        const discLine = `${discount.name}${' '.repeat(this.maxLineWidth - discount.name.length - 10 - discount.amount.toString().length)}-${discount.amount.toFixed(2)}`;
        commands.push(...this.encodeText(discLine.substring(0, this.maxLineWidth)));
        commands.push(this.LF);
      }
    }

    // Taxes
    if (totals.taxes && totals.taxes.length > 0) {
      for (const tax of totals.taxes) {
        const taxPct = tax.percent ? ` (${tax.percent}%)` : '';
        const taxLine = `${tax.name}${taxPct}${' '.repeat(this.maxLineWidth - tax.name.length - taxPct.length - 10 - tax.amount.toString().length)}${tax.amount.toFixed(2)}`;
        commands.push(...this.encodeText(taxLine.substring(0, this.maxLineWidth)));
        commands.push(this.LF);
      }
    }

    // Round-off
    if (totals.roundOff && totals.roundOff !== 0) {
      const roundLine = `Round Off${' '.repeat(this.maxLineWidth - 10 - Math.abs(totals.roundOff).toString().length)}${totals.roundOff.toFixed(2)}`;
      commands.push(...this.encodeText(roundLine.substring(0, this.maxLineWidth)));
      commands.push(this.LF);
    }

    // Separator line before total
    const separator = '='.repeat(this.maxLineWidth);
    commands.push(...this.encodeText(separator));
    commands.push(this.LF);

    // Final total (bold)
    commands.push(this.ESC, 0x45, 0x01);  // Bold on
    const totalLine = `TOTAL${' '.repeat(this.maxLineWidth - 5 - totals.total.toString().length - 3)}${totals.total.toFixed(2)}`;
    commands.push(...this.encodeText(totalLine.substring(0, this.maxLineWidth)));
    commands.push(this.ESC, 0x45, 0x00);  // Bold off
    commands.push(this.LF);

    // Message (if present)
    if (totals.message) {
      commands.push(...this.ESC_ALIGN_CENTER);
      commands.push(...this.encodeText(totals.message.substring(0, this.maxLineWidth)));
      commands.push(this.LF);
    }

    return commands;
  }

  /**
   * Encode text string to bytes (ASCII).
   */
  private encodeText(text: string): number[] {
    const codes: number[] = [];
    for (let i = 0; i < text.length; i++) {
      codes.push(text.charCodeAt(i));
    }
    return codes;
  }
}
