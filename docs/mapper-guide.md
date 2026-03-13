# Mapper Guide — Retail and Dino Integrations

## Purpose

Mappers are the boundary between an application's domain model and the
printer SDK's domain model. They implement the `IMapper<TSource, TTarget>`
interface and are the **only** place where app-specific types are allowed.

```
App domain model  →  [Mapper]  →  Printer domain model  →  [Use Case]  →  Adapter
```

---

## Retail Mappers

### RetailReceiptMapper

**Input**: `RetailOrderModel`
**Output**: `ReceiptPayload`

#### Field Mapping Table

| `RetailOrderModel` field | `ReceiptPayload` destination |
|---|---|
| `storeName` | `header.storeName` |
| `addressLines` | `header.addressLines` |
| `phone` | `header.phone` |
| `taxId` | `header.taxId` |
| `invoiceNumber` | `header.invoiceNumber` |
| `dateTime` | `header.dateTime` |
| `cashierName` | `header.cashierName` |
| `items[].name` | `sections[table].rows[n][0]` |
| `items[].quantity` | `sections[table].rows[n][1]` |
| `items[].unitPrice` | `sections[table].rows[n][2]` |
| `items[].lineTotal` | `sections[table].rows[n][3]` |
| `items[].discount` | extra discount row below item |
| `totals.subtotal` | totals table row |
| `totals.totalDiscount` | totals table row (only if > 0) |
| `totals.totalTax` | totals table row |
| `totals.grandTotal` | totals table row (bold) |
| `totals.amountTendered` | totals table row |
| `totals.changeReturned` | totals table row |
| `paymentMethods[].method` | payment section table row |
| `paymentMethods[].reference` | appended to method name |
| `taxBreakdown[].label` | tax summary section |
| `taxBreakdown[].taxableAmount` | tax summary table |
| `taxBreakdown[].taxAmount` | tax summary table |
| `footerMessage` | `footer.message` |
| `returnPolicy` | `footer.policyText` |
| `websiteUrl` | `footer.websiteUrl` |
| `upiQr` | `qr.value` |

### RetailLabelMapper

**Input**: `RetailProductModel`
**Output**: `LabelPayload`

| `RetailProductModel` field | `LabelPayload` destination |
|---|---|
| `name` | `title` |
| `barcode` | `barcode.value` |
| `barcodeType` | `barcode.type` |
| `variant` | `subText` |
| `price` | `price` |
| `labelWidthMm` | `width` |
| `labelHeightMm` | `height` |
| `copies` | `copies` |
| `mrp` | `metadata.MRP` |
| `expiryDate` | `metadata.Expiry` |
| `category` | `metadata.Category` |

---

## Dino Mappers

### DinoReceiptMapper

**Input**: `DinoTableData`
**Output**: `ReceiptPayload`

Dino receipts group items by **course** (Starters / Main Course / Desserts).
Each course is rendered as a labelled section followed by an item table.

| `DinoTableData` field | `ReceiptPayload` destination |
|---|---|
| `restaurantName` | `header.storeName` |
| `addressLines` | `header.addressLines` |
| `phone` | `header.phone` |
| `gstin` | `header.taxId` |
| `billNumber` | `header.invoiceNumber` |
| `dateTime` | `header.dateTime` |
| `tableName` + `covers` | text section at top of body |
| `serverName` | text section at top of body |
| `courses[].courseLabel` | bold text section heading |
| `courses[].items[].name` | item table row |
| `courses[].items[].quantity` | item table row |
| `courses[].items[].lineTotal` | item table row |
| `courses[].items[].notes` | appended to item name |
| voided items | excluded from output |
| `billing.subtotal` | billing table |
| `billing.serviceCharge` | billing table (if > 0) |
| `billing.cgst` + `cgstRate` | billing table |
| `billing.sgst` + `sgstRate` | billing table |
| `billing.grandTotal` | billing table |
| `billing.paymentMethod` | billing table |
| `billing.amountPaid` | billing table |
| `billing.change` | billing table |
| `fssai` | centred text section near footer |
| `footerMessage` | `footer.message` |
| `feedbackUrl` | `footer.websiteUrl` + `qr.value` |

### DinoLabelMapper

**Input**: `DinoBarcodeItem`
**Output**: `LabelPayload`

Direct field-for-field mapping — see source file for the mapping table.

---

## Adding a New Mapper

1. Define your app-domain model interfaces in a `*Models.ts` file alongside the mapper.
2. Create a class implementing `IMapper<YourModel, ReceiptPayload>` or `IMapper<YourModel, LabelPayload>`.
3. Inject the mapper into your ViewModel or service class.
4. Write unit tests in `tests/unit/mappers/` following the existing test files.

### Extension Points

- **Async mappers**: If your mapper needs to fetch a logo from storage,
  implement `IAsyncMapper<TSource, TTarget>` instead of `IMapper`.
- **Composite mappers**: A mapper can delegate to sub-mappers (e.g., a
  `TaxSectionMapper`) while keeping each sub-mapper unit-testable.
- **Custom sections**: Add new `ReceiptSection` types by extending the union
  in `ReceiptPayload.ts` and adding a corresponding `case` in `BaseReceiptRenderer.renderSection()`.
