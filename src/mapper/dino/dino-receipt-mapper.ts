import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
} from '@domain/index';
import { DinoBillingDetails, DinoKOTData } from './dino-models';

export class DinoReceiptMapper {
  mapBill(bill: DinoBillingDetails): NormalizedReceiptPayload {
    const sections: ReceiptSection[] = [];

    if (bill.logoBase64) {
      sections.push({ type: 'image', content: bill.logoBase64, alignment: 'center' });
    }
    sections.push({ type: 'text', content: bill.restaurantName, alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: bill.restaurantAddress, alignment: 'center', fontSize: 'small' });
    if (bill.restaurantPhone) {
      sections.push({ type: 'text', content: `Ph: ${bill.restaurantPhone}`, alignment: 'center', fontSize: 'small' });
    }
    if (bill.gstNumber) {
      sections.push({ type: 'text', content: `GSTIN: ${bill.gstNumber}`, alignment: 'center', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    const label = bill.isKOT ? 'KOT' : bill.isPreBill ? 'PRE-BILL' : 'TAX INVOICE';
    sections.push({ type: 'text', content: label, alignment: 'center', bold: true });

    if (bill.tokenNumber) {
      sections.push({ type: 'text', content: `Token: ${bill.tokenNumber}`, alignment: 'center', bold: true, fontSize: 'large' });
    }
    if (bill.kotNumber) {
      sections.push({ type: 'text', content: `KOT No: ${bill.kotNumber}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'text', content: `Bill No: ${bill.billNumber}`, alignment: 'left', fontSize: 'small' });
    sections.push({ type: 'text', content: `Date: ${bill.billDate.toLocaleDateString()}`, alignment: 'left', fontSize: 'small' });
    if (bill.cashierName) {
      sections.push({ type: 'text', content: `Server: ${bill.cashierName}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    const items: ReceiptItemRow[] = bill.items.map((item) => ({
      name: item.itemName + (item.notes ? ` (${item.notes})` : ''),
      quantity: item.quantity,
      unitPrice: item.rate,
      totalPrice: item.amount,
      itemCode: item.itemId,
      taxPercent: item.taxPercent,
      discount: item.discount,
    }));

    const totals: ReceiptTotalsSection = {
      subtotal: bill.subtotal,
      discounts: bill.discount && bill.discount > 0 ? [{ name: 'Discount', amount: bill.discount }] : undefined,
      taxes: bill.taxSummary?.map((t) => ({ name: t.name, amount: t.amount })),
      total: bill.grandTotal,
    };

    sections.push({ type: 'line', content: '-' });
    if (!bill.isKOT && !bill.isPreBill) {
      sections.push({ type: 'barcode', content: bill.billNumber, barcodeType: 'code128', alignment: 'center' });
    }
    if (bill.footerMessage) {
      sections.push({ type: 'text', content: bill.footerMessage, alignment: 'center', fontSize: 'small' });
    }
    sections.push({ type: 'text', content: 'Thank you! Come again!', alignment: 'center', fontSize: 'small' });

    return {
      header: sections,
      items,
      totals,
      extensions: {
        kotData: {
          tokenNumber: bill.tokenNumber,
          printType: bill.isKOT ? 'kot' : bill.isPreBill ? 'final_bill' : 'final_bill',
        },
      },
    };
  }

  mapKOT(kot: DinoKOTData): NormalizedReceiptPayload {
    const sections: ReceiptSection[] = [];
    sections.push({ type: 'text', content: 'KITCHEN ORDER TICKET', alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: `KOT No: ${kot.kotNumber}`, alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: `Table: ${kot.tableData.tableNumber}`, alignment: 'left', bold: true });
    if (kot.tableData.coverCount) {
      sections.push({ type: 'text', content: `Covers: ${kot.tableData.coverCount}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'text', content: `Server: ${kot.serverName ?? '-'}`, alignment: 'left', fontSize: 'small' });
    sections.push({ type: 'text', content: `Time: ${kot.orderTime.toLocaleTimeString()}`, alignment: 'left', fontSize: 'small' });
    sections.push({ type: 'line', content: '=' });

    const items: ReceiptItemRow[] = kot.items.map((item) => ({
      name: item.itemName + (item.notes ? `\n  >> ${item.notes}` : ''),
      quantity: item.quantity,
      unitPrice: item.rate,
      totalPrice: item.amount,
      itemCode: item.itemId,
    }));

    if (kot.specialInstructions) {
      sections.push({ type: 'text', content: `Note: ${kot.specialInstructions}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '=' });

    const total = kot.items.reduce((sum, i) => sum + i.amount, 0);
    const totals: ReceiptTotalsSection = {
      subtotal: total,
      total,
    };

    return {
      header: sections,
      items,
      totals,
      extensions: {
        kotData: {
          tableNumber: kot.tableData.tableNumber,
          printType: 'kot',
        },
      },
    };
  }
}
