import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
} from '@domain/index';
import { DinoBillingDetails, DinoKOTData } from './dino-models';

/**
 * Maps Dino POS billing data into a NormalizedReceiptPayload.
 * Supports full bills, pre-bills, and KOT (Kitchen Order Tickets).
 * Table data, token numbers, and KOT fields are carried through extension hooks.
 */
export class DinoReceiptMapper {
  mapBill(bill: DinoBillingDetails): NormalizedReceiptPayload {
    const sections: ReceiptSection[] = [];

    // Header
    if (bill.logoBase64) {
      sections.push({ type: 'image', content: bill.logoBase64, alignment: 'center' });
    }
    sections.push({ type: 'text', content: bill.restaurantName, alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: bill.restaurantAddress, alignment: 'center', fontSize: 'small' });
    if (bill.restaurantPhone) {
      sections.push({ type: 'text', content: `Ph: ${bill.restaurantPhone}`, alignment: 'center', fontSize: 'small' });
    }
    if (bill.fssaiNumber) {
      sections.push({ type: 'text', content: `FSSAI: ${bill.fssaiNumber}`, alignment: 'center', fontSize: 'small' });
    }
    if (bill.gstNumber) {
      sections.push({ type: 'text', content: `GSTIN: ${bill.gstNumber}`, alignment: 'center', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    // Bill type label
    const label = bill.isKOT ? 'KOT' : bill.isPreBill ? 'PRE-BILL' : 'TAX INVOICE';
    sections.push({ type: 'text', content: label, alignment: 'center', bold: true });

    if (bill.tokenNumber) {
      sections.push({ type: 'text', content: `Token: ${bill.tokenNumber}`, alignment: 'center', bold: true, fontSize: 'large' });
    }
    if (bill.kotNumber) {
      sections.push({ type: 'text', content: `KOT No: ${bill.kotNumber}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'text', content: `Bill No: ${bill.billNumber}`, alignment: 'left', fontSize: 'small' });
    sections.push({
      type: 'text',
      content: `Date: ${bill.billDate.toLocaleDateString()} ${bill.billDate.toLocaleTimeString()}`,
      alignment: 'left',
      fontSize: 'small',
    });
    if (bill.cashierName) {
      sections.push({ type: 'text', content: `Server: ${bill.cashierName}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '-' });

    // Items
    const items: ReceiptItemRow[] = bill.items.map((item) => ({
      name: item.itemName + (item.notes ? ` (${item.notes})` : ''),
      quantity: item.quantity,
      unitPrice: item.rate,
      totalPrice: item.amount,
      itemCode: item.itemId,
      taxPercent: item.taxPercent,
      discount: item.discount,
    }));

    // Totals
    const discounts = bill.discount && bill.discount > 0
      ? [{ name: 'Discount', amount: bill.discount }]
      : undefined;

    const totals: ReceiptTotalsSection = {
      subtotal: bill.subtotal,
      discounts,
      taxes: bill.taxSummary?.map((t) => ({
        name: t.name,
        percent: 0,
        amount: t.amount,
      })),
      grandTotal: bill.grandTotal,
      serviceCharge: bill.serviceCharge,
      payments: bill.paymentMode
        ? [{ mode: bill.paymentMode, amount: bill.amountPaid ?? bill.grandTotal, change: bill.changeReturned }]
        : undefined,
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
      header: {
        storeName: bill.restaurantName,
        storeAddress: bill.restaurantAddress,
        storePhone: bill.restaurantPhone,
        gstin: bill.gstNumber,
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
        note: bill.footerMessage,
        thankYouMessage: 'Thank you! Come again!',
      },
      extensions: {
        dinoData: {
          isPreBill: bill.isPreBill,
          isKOT: bill.isKOT,
          kotNumber: bill.kotNumber,
          tokenNumber: bill.tokenNumber,
        },
      },
    } as NormalizedReceiptPayload;
  }

  mapKOT(kot: DinoKOTData): NormalizedReceiptPayload {
    const sections: ReceiptSection[] = [];
    sections.push({ type: 'text', content: 'KITCHEN ORDER TICKET', alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: `KOT No: ${kot.kotNumber}`, alignment: 'center', bold: true, fontSize: 'large' });
    sections.push({ type: 'text', content: `Table: ${kot.tableData.tableNumber}`, alignment: 'left', bold: true });
    if (kot.tableData.tableSection) {
      sections.push({ type: 'text', content: `Section: ${kot.tableData.tableSection}`, alignment: 'left', fontSize: 'small' });
    }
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
      sections.push({ type: 'line', content: '-' });
      sections.push({ type: 'text', content: `Note: ${kot.specialInstructions}`, alignment: 'left', fontSize: 'small' });
    }
    sections.push({ type: 'line', content: '=' });

    const totals: ReceiptTotalsSection = {
      subtotal: kot.items.reduce((sum, i) => sum + i.amount, 0),
      grandTotal: kot.items.reduce((sum, i) => sum + i.amount, 0),
    };

    return {
      header: { storeName: 'KITCHEN', storeAddress: '' },
      billInfo: { billNumber: kot.kotNumber, billDate: kot.orderTime },
      items,
      totals,
      sections,
      extensions: {
        dinoData: {
          isKOT: true,
          kotNumber: kot.kotNumber,
          tableNumber: kot.tableData.tableNumber,
        },
      },
    } as NormalizedReceiptPayload;
  }
}
