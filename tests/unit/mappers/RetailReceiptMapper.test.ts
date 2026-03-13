import { RetailReceiptMapper } from '../../../src/mappers/retail/RetailReceiptMapper';
import { RetailOrderModel } from '../../../src/mappers/retail/RetailModels';
import { PrinterError, PrinterErrorCode } from '../../../src/domain/models/PrinterError';

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildSampleOrder(overrides: Partial<RetailOrderModel> = {}): RetailOrderModel {
  return {
    orderId: 'ORD-001',
    invoiceNumber: 'INV-001',
    storeName: 'Nukkad Test Store',
    addressLines: ['123 Main Street', 'Mumbai - 400001'],
    phone: '9876543210',
    taxId: '27AABCN1234F1Z5',
    dateTime: '2024-06-01 09:30',
    cashierName: 'Anita',
    items: [
      {
        sku: 'SKU-001',
        name: 'Tata Salt 1kg',
        quantity: 2,
        unitPrice: 22,
        lineTotal: 44,
        taxRate: 0.05,
        taxAmount: 2.2,
      },
      {
        sku: 'SKU-002',
        name: 'Surf Excel 500g',
        quantity: 1,
        unitPrice: 95,
        lineTotal: 95,
        taxRate: 0.12,
        taxAmount: 11.4,
        discount: 10,
      },
    ],
    totals: {
      subtotal: 139,
      totalDiscount: 10,
      totalTax: 13.6,
      grandTotal: 142.6,
    },
    paymentMethods: [
      { method: 'UPI', amount: 142.6, reference: 'TXN123456' },
    ],
    taxBreakdown: [
      { label: 'GST 5%',  taxableAmount: 44,  taxAmount: 2.2  },
      { label: 'GST 12%', taxableAmount: 85,  taxAmount: 10.2 },
    ],
    ...overrides,
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('RetailReceiptMapper', () => {
  const mapper = new RetailReceiptMapper();

  it('should map storeName to header.storeName', () => {
    const payload = mapper.map(buildSampleOrder());
    expect(payload.header.storeName).toBe('Nukkad Test Store');
  });

  it('should map invoiceNumber and cashierName to header', () => {
    const payload = mapper.map(buildSampleOrder());
    expect(payload.header.invoiceNumber).toBe('INV-001');
    expect(payload.header.cashierName).toBe('Anita');
  });

  it('should produce sections array containing item table and totals table', () => {
    const payload = mapper.map(buildSampleOrder());
    const tableTypes = payload.sections.map(s => s.type);
    expect(tableTypes).toContain('table');
    expect(tableTypes).toContain('divider');
  });

  it('should include a table section with row for each order item', () => {
    const order = buildSampleOrder();
    const payload = mapper.map(order);

    // Find the first table section (items table)
    const itemsTable = payload.sections.find(
      s => s.type === 'table' && s.rows && s.rows.some(r => r[0].includes('Tata Salt')),
    );
    expect(itemsTable).toBeDefined();
  });

  it('should include grand total in a table section', () => {
    const payload = mapper.map(buildSampleOrder());
    const totalsTable = payload.sections.find(
      s => s.type === 'table' && s.rows?.some(r => r[0] === 'GRAND TOTAL'),
    );
    expect(totalsTable).toBeDefined();
  });

  it('should map UPI payment method with reference', () => {
    const payload = mapper.map(buildSampleOrder());
    const paymentSection = payload.sections.find(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('UPI')),
    );
    expect(paymentSection).toBeDefined();
    const upiRow = paymentSection!.rows!.find(r => r[0].includes('UPI'));
    expect(upiRow).toBeDefined();
    expect(upiRow![0]).toContain('TXN123456');
  });

  it('should include tax breakdown section when taxBreakdown is non-empty', () => {
    const payload = mapper.map(buildSampleOrder());
    const taxSection = payload.sections.find(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('GST 5%')),
    );
    expect(taxSection).toBeDefined();
  });

  it('should produce default footer message when footerMessage is absent', () => {
    const payload = mapper.map(buildSampleOrder());
    expect(payload.footer.message).toContain('Thank you');
  });

  it('should include discount row in items table when discount > 0', () => {
    const payload = mapper.map(buildSampleOrder());
    const hasDiscountRow = payload.sections.some(
      s => s.type === 'table' && s.rows?.some(r => r[0].trim().includes('Discount')),
    );
    expect(hasDiscountRow).toBe(true);
  });

  it('should throw INVALID_PAYLOAD when storeName is empty', () => {
    expect(() => mapper.map(buildSampleOrder({ storeName: '' }))).toThrow(
      expect.objectContaining({ code: PrinterErrorCode.INVALID_PAYLOAD }),
    );
  });

  it('should throw INVALID_PAYLOAD when items array is empty', () => {
    expect(() => mapper.map(buildSampleOrder({ items: [] }))).toThrow(
      expect.objectContaining({ code: PrinterErrorCode.INVALID_PAYLOAD }),
    );
  });

  it('should include QR section when upiQr is set', () => {
    const order = buildSampleOrder({ upiQr: 'upi://pay?pa=test@upi' });
    const payload = mapper.map(order);
    expect(payload.qr).toBeDefined();
    expect(payload.qr!.value).toBe('upi://pay?pa=test@upi');
  });
});
