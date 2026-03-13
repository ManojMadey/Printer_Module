import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
} from '@domain/index';
import { RetailBillData } from './retail-models';

/**
 * Maps Retail POS BillData into a NormalizedReceiptPayload.
 * Retail-specific fields (HSN, GSTIN, batch, refund) are mapped to
 * standard receipt sections or optional extension hooks.
 */
export class RetailReceiptMapper {
  map(bill: RetailBillData): NormalizedReceiptPayload {
    const sections: ReceiptSection[] = [];

    // Header
    if (bill.logoBase64) {
      sections.push({ type: 'image', content: bill.logoBase64, alignment: 'center' });
    }
    sections.push({ type: 'text', content: bill.storeName, alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: bill.storeAddress, alignment: 'center', fontSize: 'small' });
    if (bill.storePhone) {
      sections.push({ type: 'text', content: `Ph: ${bill.storePhone}`, alignment: 'center', fontSize: 'small' });
    }
    if (bill.storeGstin) {
      sections.push({ type: 'text', content: `GSTIN: ${bill.storeGstin}`, alignment: 'center', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    // Bill info
    const billType = bill.isRefund ? 'REFUND RECEIPT' : 'TAX INVOICE';
    sections.push({ type: 'text', content: billType, alignment: 'center', bold: true });
    sections.push({ type: 'text', content: `Bill No: ${bill.billNumber}`, alignment: 'left', fontSize: 'small' });
    sections.push({
      type: 'text',
      content: `Date: ${bill.billDate.toLocaleDateString()} ${bill.billDate.toLocaleTimeString()}`,
      alignment: 'left',
      fontSize: 'small',
    });
    if (bill.cashierName) {
      sections.push({ type: 'text', content: `Cashier: ${bill.cashierName}`, alignment: 'left', fontSize: 'small' });
    }
    if (bill.isRefund && bill.refundBillNumber) {
      sections.push({ type: 'text', content: `Ref Bill: ${bill.refundBillNumber}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    // Items
    const items: ReceiptItemRow[] = bill.items.map((item) => ({
      name: item.itemName,
      quantity: item.quantity,
      unitPrice: item.sellingPrice,
      totalPrice: item.totalAmount,
      itemCode: item.itemCode,
      hsnCode: item.hsnCode,
      taxPercent: item.taxPercent,
      discount: item.discountAmount,
      batchInfo: item.batchNumber,
    }));

    // Totals
    const totals: ReceiptTotalsSection = {
      subtotal: bill.subtotal,
      discounts: bill.totalDiscount > 0
        ? [{ name: 'Total Discount', amount: bill.totalDiscount }]
        : undefined,
      taxes: bill.taxSummary.map((t) => ({
        name: t.taxName,
        percent: t.taxPercent,
        amount: t.taxAmount,
      })),
      grandTotal: bill.grandTotal,
      roundOff: bill.roundOff,
      payments: bill.payments.map((p) => ({
        mode: p.paymentMode,
        amount: p.amountPaid,
        reference: p.transactionId ?? p.upiRef,
        change: p.changeReturned,
      })),
    };

    // Barcode for bill number
    sections.push({ type: 'line', content: '-' });
    sections.push({ type: 'barcode', content: bill.billNumber, barcodeType: 'code128', alignment: 'center' });

    // Footer
    if (bill.footerNote) {
      sections.push({ type: 'line', content: '-' });
      sections.push({ type: 'text', content: bill.footerNote, alignment: 'center', fontSize: 'small' });
    }
    sections.push({ type: 'text', content: 'Thank you! Visit again.', alignment: 'center', fontSize: 'small' });

    return {
      header: {
        storeName: bill.storeName,
        storeAddress: bill.storeAddress,
        storePhone: bill.storePhone,
        gstin: bill.storeGstin,
        logoBase64: bill.logoBase64,
      },
      billInfo: {
        billNumber: bill.billNumber,
        billDate: bill.billDate,
        cashierName: bill.cashierName,
      },
      items,
      totals,
      sections,
      footer: {
        note: bill.footerNote,
        thankYouMessage: 'Thank you! Visit again.',
      },
      extensions: {
        retailData: {
          isRefund: bill.isRefund,
          refundBillNumber: bill.refundBillNumber,
        },
      },
    } as NormalizedReceiptPayload;
  }
}
