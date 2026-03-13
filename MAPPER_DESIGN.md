# Mapper Design - App-Specific to Normalized Payloads

## Overview

The **Mapper Layer** transforms Retail and Dino POS business models into normalized printer payloads. This layer lives **outside the shared printer module** (in each app), ensuring the shared module remains agnostic to business logic.

---

## 1. Problem Statement

### Retail POS Model (Simplified)

```typescript
interface Bill {
  billNumber: string;
  billDate: Date;
  customerName?: string;
  items: BillProduct[];
  taxDetails: TaxDetails[];
  discountAmount: number;
  paymentMethods: PaymentMethod[];
  totalAmount: number;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  gstin: string;
}

interface BillProduct {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  hsnCode?: string;
  batchNumber?: string;
  discount?: number;
  tax: number;
}

interface TaxDetails {
  taxType: 'CGST' | 'SGST' | 'IGST';
  percent: number;
  taxableAmount: number;
  taxAmount: number;
}
```

### Dino POS Model (Simplified)

```typescript
interface TableData {
  tableNumber: number;
  guestCount: number;
  items: MenuCartItem[];
  status: 'open' | 'settled';
  billingDetails?: BillingDetails;
}

interface MenuCartItem {
  itemId: string;
  itemName: string;
  quantity: number;
  rate: number;
  addOns?: AddOn[];
  notes?: string;
  tax: number;
}

interface BillingDetails {
  subtotal: number;
  discounts?: Discount[];
  taxes?: TaxDetail[];
  roundOff?: number;
  totalAmount: number;
  paymentMethod: string;
  tokenNumber?: string;
}
```

### Challenge

These models are **incompatible**. Retail has HSN codes, Dino has table numbers. We need a **normalized, app-agnostic format** that both can produce.

**Solution**: `NormalizedReceiptPayload` defined in `API_CONTRACT.md`.

---

## 2. Mapper Architecture

### 2.1 Mapper Interface

```typescript
/**
 * Base interface that all app-specific mappers must implement.
 */
interface IReceiptMapper {
  /**
   * Transform app-specific model to normalized payload.
   *
   * @param source - App's business model
   * @returns Normalized receipt payload (printer-ready)
   */
  map(source: unknown): NormalizedReceiptPayload;

  /**
   * Validate that mapper can handle the source.
   *
   * @param source - Source model
   * @returns True if this mapper can process it
   */
  canHandle(source: unknown): boolean;
}

interface ILabelMapper {
  map(source: unknown): NormalizedLabelPayload;
  canHandle(source: unknown): boolean;
}
```

### 2.2 Folder Structure

```
apps/
├── retail-pos/
│   └── src/
│       └── printer/
│           ├── retail-receipt-mapper.ts     # Maps Bill → Receipt
│           ├── retail-label-mapper.ts       # Maps Product → Label
│           └── retail-mapper-config.ts      # Logo, defaults, etc.
│
└── dino-pos/
    └── src/
        └── printer/
            ├── dino-receipt-mapper.ts       # Maps TableData → Receipt
            ├── dino-label-mapper.ts         # Maps MenuItem → Label
            └── dino-mapper-config.ts        # Table numbers, etc.
```

---

## 3. Retail Receipt Mapper

### 3.1 Mapping Logic

```typescript
import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
  IReceiptMapper
} from '@nukkadshops/printer-module';

/**
 * Transforms Retail POS Bill model to NormalizedReceiptPayload.
 */
export class RetailReceiptMapper implements IReceiptMapper {
  private config: RetailMapperConfig;

  constructor(config: RetailMapperConfig) {
    this.config = config;
  }

  canHandle(source: unknown): boolean {
    return (
      source &&
      typeof source === 'object' &&
      'billNumber' in source &&
      'items' in source &&
      'totalAmount' in source
    );
  }

  map(bill: Bill): NormalizedReceiptPayload {
    return {
      header: this.mapHeader(bill),
      items: this.mapItems(bill.items),
      totals: this.mapTotals(bill),
      footer: this.mapFooter(bill),
      extensions: {
        invoiceData: {
          invoiceNumber: bill.billNumber,
          invoiceDate: bill.billDate
        },
        metadata: {
          paymentMethods: bill.paymentMethods
        }
      }
    };
  }

  /**
   * Header: Shop name, address, GSTIN, bill number.
   */
  private mapHeader(bill: Bill): ReceiptSection[] {
    return [
      {
        type: 'image',
        content: this.config.logoBuffer,
        alignment: 'center',
        width: 180  // pixels, scaled to fit 48-char width
      },
      {
        type: 'text',
        content: bill.shopName,
        alignment: 'center',
        bold: true,
        fontSize: 'normal'
      },
      {
        type: 'text',
        content: bill.shopAddress,
        alignment: 'center',
        fontSize: 'small'
      },
      {
        type: 'text',
        content: `Ph: ${bill.shopPhone}`,
        alignment: 'center',
        fontSize: 'small'
      },
      {
        type: 'text',
        content: `GSTIN: ${bill.gstin}`,
        alignment: 'center',
        fontSize: 'small'
      },
      {
        type: 'line',
        content: '',
        alignment: 'center'
      },
      {
        type: 'text',
        content: `Bill #: ${bill.billNumber}`,
        alignment: 'left',
        fontSize: 'small'
      },
      {
        type: 'text',
        content: `Date: ${this.formatDate(bill.billDate)}`,
        alignment: 'left',
        fontSize: 'small'
      },
      {
        type: 'text',
        content: `Time: ${this.formatTime(bill.billDate)}`,
        alignment: 'left',
        fontSize: 'small'
      },
      {
        type: 'line',
        content: '',
        alignment: 'center'
      }
    ];
  }

  /**
   * Items: Product rows with quantity, rate, total.
   */
  private mapItems(billProducts: BillProduct[]): ReceiptItemRow[] {
    return billProducts.map((product) => ({
      name: product.productName,
      quantity: product.quantity,
      unitPrice: product.unitPrice,
      totalPrice: product.quantity * product.unitPrice - (product.discount || 0),
      itemCode: product.productId,
      hsnCode: product.hsnCode,
      batchInfo: product.batchNumber,
      taxPercent: product.tax
    }));
  }

  /**
   * Totals: Subtotal, tax breakdown, discounts, final total.
   */
  private mapTotals(bill: Bill): ReceiptTotalsSection {
    const subtotal = bill.items.reduce((sum, item) => {
      return sum + item.quantity * item.unitPrice;
    }, 0);

    return {
      subtotal,
      discounts: bill.discountAmount > 0
        ? [{ name: 'Discount', amount: bill.discountAmount }]
        : undefined,
      taxes: bill.taxDetails.map((tax) => ({
        name: tax.taxType,
        percent: tax.percent,
        amount: tax.taxAmount
      })),
      total: bill.totalAmount,
      message: this.config.footerMessage
    };
  }

  /**
   * Footer: Thank you, return policy, next visit offer.
   */
  private mapFooter(bill: Bill): ReceiptSection[] {
    return [
      {
        type: 'line',
        content: ''
      },
      {
        type: 'text',
        content: 'THANK YOU FOR YOUR PURCHASE',
        alignment: 'center',
        bold: true
      },
      {
        type: 'text',
        content: this.config.returnPolicyText,
        alignment: 'center',
        fontSize: 'small'
      },
      {
        type: 'text',
        content: `Visit us again: ${this.config.websiteUrl}`,
        alignment: 'center',
        fontSize: 'small'
      },
      {
        type: 'qr',
        content: bill.billNumber,  // Encode bill number as QR for easy lookup
        alignment: 'center'
      }
    ];
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-IN', { dateStyle: 'short' });
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString('en-IN', { hour12: true });
  }
}

interface RetailMapperConfig {
  logoBuffer?: Buffer;  // Shop logo
  footerMessage?: string;
  returnPolicyText: string;
  websiteUrl: string;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  gstin: string;
}
```

### 3.2 Retail Label Mapper

```typescript
import { NormalizedLabelPayload, ILabelMapper } from '@nukkadshops/printer-module';

export class RetailLabelMapper implements ILabelMapper {
  canHandle(source: unknown): boolean {
    return source && typeof source === 'object' && 'productId' in source;
  }

  map(product: Product): NormalizedLabelPayload {
    return {
      barcode: product.barcode,
      barcodeType: 'code128',
      mrp: product.mrp,
      productName: product.name,
      additionalInfo: new Map([
        ['HSN Code', product.hsnCode],
        ['Batch', product.batchNumber],
        ['Expiry', product.expiryDate?.toLocaleDateString() || 'N/A']
      ]),
      options: {
        copies: 1,
        strikeThroughMrp: false
      }
    };
  }
}
```

---

## 4. Dino Receipt Mapper

### 4.1 Mapping Logic

```typescript
import {
  NormalizedReceiptPayload,
  ReceiptSection,
  ReceiptItemRow,
  ReceiptTotalsSection,
  IReceiptMapper
} from '@nukkadshops/printer-module';

/**
 * Transforms Dino POS TableData (KOT) to NormalizedReceiptPayload.
 * Handles both KOT (pre-bill) and final bill printing.
 */
export class DinoReceiptMapper implements IReceiptMapper {
  private config: DinoMapperConfig;

  constructor(config: DinoMapperConfig) {
    this.config = config;
  }

  canHandle(source: unknown): boolean {
    return (
      source &&
      typeof source === 'object' &&
      'tableNumber' in source &&
      'items' in source
    );
  }

  map(tableData: TableData, printType: 'kot' | 'final_bill' = 'kot'): NormalizedReceiptPayload {
    return {
      header: this.mapHeader(tableData),
      items: this.mapItems(tableData.items),
      totals: this.mapTotals(tableData),
      footer: printType === 'kot' ? this.mapKotFooter() : this.mapFinalBillFooter(),
      options: {
        copies: 1,
        cutPaper: printType === 'final_bill',
        skipFinal: printType === 'kot'  // KOT doesn't finalize
      },
      extensions: {
        kotData: {
          tableNumber: tableData.tableNumber,
          guestCount: tableData.guestCount,
          tokenNumber: tableData.billingDetails?.tokenNumber,
          printType
        }
      }
    };
  }

  /**
   * Header: Restaurant name, table number, guest count, timestamp.
   */
  private mapHeader(tableData: TableData): ReceiptSection[] {
    return [
      {
        type: 'text',
        content: this.config.restaurantName,
        alignment: 'center',
        bold: true,
        fontSize: 'normal'
      },
      {
        type: 'text',
        content: `Table: ${tableData.tableNumber} | Guests: ${tableData.guestCount}`,
        alignment: 'center',
        fontSize: 'normal'
      },
      {
        type: 'text',
        content: `KOT: ${new Date().toLocaleTimeString('en-IN')}`,
        alignment: 'left',
        fontSize: 'small'
      },
      {
        type: 'line',
        content: ''
      }
    ];
  }

  /**
   * Items: Menu items with add-ons and special instructions.
   */
  private mapItems(items: MenuCartItem[]): ReceiptItemRow[] {
    return items.flatMap((item) => {
      // Main item row
      const rows: ReceiptItemRow[] = [
        {
          name: item.itemName,
          quantity: item.quantity,
          unitPrice: item.rate,
          totalPrice: item.quantity * item.rate,
          alignment: 'left'
        }
      ];

      // Add-on rows (indented)
      if (item.addOns && item.addOns.length > 0) {
        for (const addon of item.addOns) {
          rows.push({
            name: `  + ${addon.name}`,
            quantity: addon.quantity,
            unitPrice: addon.price,
            totalPrice: addon.quantity * addon.price,
            alignment: 'left'
          });
        }
      }

      // Special instructions
      if (item.notes) {
        rows.push({
          name: `  (${item.notes})`,
          quantity: 0,
          unitPrice: 0,
          totalPrice: 0,
          alignment: 'left'
        });
      }

      return rows;
    });
  }

  /**
   * Totals: Subtotal, taxes, round-off.
   */
  private mapTotals(tableData: TableData): ReceiptTotalsSection {
    const billing = tableData.billingDetails || {
      subtotal: 0,
      totalAmount: 0
    };

    return {
      subtotal: billing.subtotal,
      discounts: billing.discounts?.map((d) => ({
        name: d.name,
        amount: d.amount
      })),
      taxes: billing.taxes?.map((t) => ({
        name: t.name,
        percent: t.percent,
        amount: t.amount
      })),
      roundOff: billing.roundOff,
      total: billing.totalAmount
    };
  }

  /**
   * KOT Footer: Kitchen instructions, "For Kitchen" message.
   */
  private mapKotFooter(): ReceiptSection[] {
    return [
      {
        type: 'line',
        content: ''
      },
      {
        type: 'text',
        content: '*** FOR KITCHEN ***',
        alignment: 'center',
        bold: true
      },
      {
        type: 'text',
        content: `Server: ${this.config.currentServerName}`,
        alignment: 'center',
        fontSize: 'small'
      }
    ];
  }

  /**
   * Final Bill Footer: Thank you, payment info.
   */
  private mapFinalBillFooter(): ReceiptSection[] {
    return [
      {
        type: 'line',
        content: ''
      },
      {
        type: 'text',
        content: 'THANK YOU FOR YOUR ORDER',
        alignment: 'center',
        bold: true
      },
      {
        type: 'text',
        content: this.config.restaurantContactInfo,
        alignment: 'center',
        fontSize: 'small'
      }
    ];
  }
}

interface DinoMapperConfig {
  restaurantName: string;
  restaurantContactInfo: string;
  currentServerName: string;
  enableAdvancedFeatures?: boolean;
}
```

### 4.2 Dino Label Mapper

```typescript
export class DinoLabelMapper implements ILabelMapper {
  canHandle(source: unknown): boolean {
    return source && typeof source === 'object' && 'itemName' in source;
  }

  map(menuItem: MenuItem): NormalizedLabelPayload {
    return {
      barcode: menuItem.itemId,
      barcodeType: 'code128',
      mrp: menuItem.sellingPrice,
      productName: menuItem.itemName,
      additionalInfo: new Map([
        ['Category', menuItem.category],
        ['Price', `Rs. ${menuItem.sellingPrice}`]
      ]),
      options: {
        copies: 1,
        printSample: false
      }
    };
  }
}
```

---

## 5. Composite Mapper (Router)

A mapper that auto-detects which concrete mapper to use:

```typescript
/**
 * Automatically routes to the correct mapper based on source type.
 */
export class CompositeReceiptMapper implements IReceiptMapper {
  private mappers: IReceiptMapper[];

  constructor(mappers: IReceiptMapper[]) {
    this.mappers = mappers;
  }

  canHandle(source: unknown): boolean {
    return this.mappers.some((m) => m.canHandle(source));
  }

  map(source: unknown): NormalizedReceiptPayload {
    const mapper = this.mappers.find((m) => m.canHandle(source));
    if (!mapper) {
      throw new Error(`No mapper found for source: ${typeof source}`);
    }
    return mapper.map(source);
  }

  // Usage:
  // const mapper = new CompositeReceiptMapper([
  //   new RetailReceiptMapper(config),
  //   new DinoReceiptMapper(config)
  // ]);
  //
  // const payload = mapper.map(billOrTableData);
  // await printerService.printReceipt(deviceId, payload);
}
```

---

## 6. Mapper Validation

Each mapper should validate input and output:

```typescript
export class MapperValidator {
  static validateNormalizedReceiptPayload(payload: NormalizedReceiptPayload): void {
    if (!payload.header || payload.header.length === 0) {
      throw new Error('Receipt must have header');
    }

    if (!payload.totals) {
      throw new Error('Receipt must have totals section');
    }

    if (isNaN(payload.totals.total) || payload.totals.total < 0) {
      throw new Error('Total amount must be a positive number');
    }

    if (!Array.isArray(payload.items)) {
      throw new Error('Items must be an array');
    }

    for (const item of payload.items) {
      if (item.quantity < 0 || item.unitPrice < 0) {
        throw new Error('Quantity and price must be non-negative');
      }
    }
  }

  static validateNormalizedLabelPayload(payload: NormalizedLabelPayload): void {
    if (!payload.barcode || payload.barcode.trim() === '') {
      throw new Error('Label must have barcode content');
    }

    if (payload.mrp && payload.mrp < 0) {
      throw new Error('MRP must be non-negative');
    }
  }
}
```

---

## 7. Configuration

Each app maintains mapper configuration:

```typescript
// retail-pos/src/config/printer.config.ts
export const retailPrinterConfig: RetailMapperConfig = {
  logoBuffer: loadLogoImage('assets/logo.png'),
  footerMessage: 'Thank you for shopping with us!',
  returnPolicyText: '30-day return policy applies',
  websiteUrl: 'www.retailshop.com',
  shopName: 'Retail Shop',
  shopAddress: '123 Main St, City',
  shopPhone: '+91-1234567890',
  gstin: '18AABCU1234A1Z0'
};

// dino-pos/src/config/printer.config.ts
export const dinoPrinterConfig: DinoMapperConfig = {
  restaurantName: 'Dino Restaurant',
  restaurantContactInfo: 'Ph: +91-9876543210 | www.dino.restaurant',
  currentServerName: 'Server 1',
  enableAdvancedFeatures: true
};
```

---

## 8. Testing Mappers

```typescript
describe('RetailReceiptMapper', () => {
  let mapper: RetailReceiptMapper;

  beforeEach(() => {
    mapper = new RetailReceiptMapper(testConfig);
  });

  it('should map Bill to NormalizedReceiptPayload', () => {
    const bill: Bill = {
      billNumber: 'INV-001',
      billDate: new Date(),
      items: [
        {
          productId: 'P001',
          productName: 'Product A',
          quantity: 2,
          unitPrice: 100,
          mrp: 100,
          tax: 18
        }
      ],
      totalAmount: 236,
      // ... other fields
    };

    const payload = mapper.map(bill);

    expect(payload.header).toHaveLength(greaterThan(0));
    expect(payload.items).toHaveLength(1);
    expect(payload.totals.total).toBe(236);
  });

  it('should validate output payload', () => {
    const bill = createTestBill();
    const payload = mapper.map(bill);
    expect(() => MapperValidator.validateNormalizedReceiptPayload(payload)).not.toThrow();
  });
});
```

---

## 9. Key Principles

1. **Mappers are App Code**: Live in Retail/Dino repos, not in shared printer module
2. **Immutable Contracts**: Changes to `NormalizedReceiptPayload` require version bump
3. **Validation**: Both input (Bill/TableData) and output (payload) are validated
4. **Extensibility**: `extensions` field allows future custom sections
5. **Testability**: Mappers are pure functions; easy to unit test
6. **Reusability**: One mapper per document type (receipt, label)
7. **Composition**: CompositeMapper allows multiple mappers in one app

---

## 10. Migration from Legacy

### Retail: Printer.java → RetailReceiptMapper

Legacy `BillFormatter` logic:
- Text layout, alignment, font control → Mapped to `ReceiptSection` array
- Item table rendering → Mapped to `ReceiptItemRow` array
- Tax breakdown → Mapped to `ReceiptTotalsSection`

### Dino: PrintUtils.java → DinoReceiptMapper

Legacy `KOTFormatter` logic:
- KOT header (table, guests) → `extensions.kotData`
- Item list with add-ons → `ReceiptItemRow` with hierarchy
- Token printing → Can be mapped to separate label via mapper

---

## Summary

| Aspect | Details |
|--------|---------|
| **Ownership** | Each app owns its mappers |
| **Location** | Outside shared printer module |
| **Contract** | Implements `IReceiptMapper` / `ILabelMapper` |
| **Input** | App-specific models (Bill, TableData) |
| **Output** | `NormalizedReceiptPayload`, `NormalizedLabelPayload` |
| **Validation** | Input and output validated by mapper |
| **Extensibility** | Via `extensions` field in payloads |
| **Testing** | Pure function → Easy unit tests |
| **Version** | Maps to printer module API version |

