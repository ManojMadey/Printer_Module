/**
 * Dino POS internal models.
 * These are app-specific and must NOT enter the shared printer module directly.
 * Use DinoReceiptMapper / DinoLabelMapper to convert to normalized payloads.
 */

export interface DinoOrderItem {
  itemId: string;
  itemName: string;
  category?: string;
  quantity: number;
  rate: number;
  amount: number;
  taxPercent?: number;
  taxAmount?: number;
  discount?: number;
  notes?: string;       // Special instructions (KOT notes)
  isKotItem?: boolean;
}

export interface DinoTableData {
  tableNumber: string;
  tableSection?: string;
  coverCount?: number;
  serverName?: string;
  orderTime?: Date;
}

export interface DinoBillingDetails {
  billNumber: string;
  billDate: Date;
  restaurantName: string;
  restaurantAddress: string;
  restaurantPhone?: string;
  fssaiNumber?: string;
  gstNumber?: string;
  cashierName?: string;
  items: DinoOrderItem[];
  subtotal: number;
  serviceCharge?: number;
  serviceChargePercent?: number;
  discount?: number;
  taxSummary?: Array<{ name: string; amount: number }>;
  totalTax: number;
  grandTotal: number;
  amountPaid?: number;
  changeReturned?: number;
  paymentMode?: string;
  tokenNumber?: string;
  isPreBill?: boolean;
  isKOT?: boolean;
  kotNumber?: string;
  logoBase64?: string;
  footerMessage?: string;
}

export interface DinoKOTData {
  kotNumber: string;
  tableData: DinoTableData;
  items: DinoOrderItem[];
  orderTime: Date;
  serverName?: string;
  specialInstructions?: string;
}

export interface DinoLabelData {
  itemId: string;
  itemName: string;
  price: number;
  barcode?: string;
  category?: string;
}
