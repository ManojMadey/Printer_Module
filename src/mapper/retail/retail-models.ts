/**
 * Retail POS internal models.
 * These are app-specific and must NOT enter the shared printer module directly.
 * Use RetailReceiptMapper / RetailLabelMapper to convert to normalized payloads.
 */

export interface RetailOrderItem {
  itemCode: string;
  itemName: string;
  hsnCode?: string;
  quantity: number;
  unit: string;
  mrp: number;
  sellingPrice: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface RetailPaymentInfo {
  paymentMode: 'cash' | 'card' | 'upi' | 'wallet' | 'credit';
  amountPaid: number;
  changeReturned?: number;
  transactionId?: string;
  cardLastFour?: string;
  upiRef?: string;
}

export interface RetailTaxSummary {
  taxName: string;     // e.g. "CGST 9%"
  taxPercent: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface RetailBillData {
  billNumber: string;
  billDate: Date;
  storeName: string;
  storeAddress: string;
  storePhone?: string;
  storeGstin?: string;
  cashierName?: string;
  items: RetailOrderItem[];
  subtotal: number;
  totalDiscount: number;
  taxSummary: RetailTaxSummary[];
  totalTax: number;
  roundOff?: number;
  grandTotal: number;
  payments: RetailPaymentInfo[];
  logoBase64?: string;
  footerNote?: string;
  isRefund?: boolean;
  refundBillNumber?: string;
}

export interface RetailLabelData {
  itemCode: string;
  itemName: string;
  mrp: number;
  sellingPrice?: number;
  batchNumber?: string;
  expiryDate?: Date;
  hsnCode?: string;
  barcode?: string;
  barcodeType?: 'code128' | 'ean13' | 'upca';
}
