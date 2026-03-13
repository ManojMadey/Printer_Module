import { RetailReceiptMapper } from '@mapper/retail';
import { RetailBillData } from '@mapper/retail/retail-models';

describe('RetailReceiptMapper', () => {
  it('should map retail bill to normalized receipt payload', () => {
    const mapper = new RetailReceiptMapper();
    const bill: RetailBillData = {
      billNumber: 'INV-001',
      billDate: new Date(),
      storeName: 'Test Store',
      storeAddress: 'Test Address',
      items: [
        {
          itemCode: 'SKU-001',
          itemName: 'Product A',
          quantity: 2,
          unit: 'pcs',
          mrp: 100,
          sellingPrice: 90,
          discountAmount: 20,
          taxPercent: 5,
          taxAmount: 8,
          totalAmount: 160,
        },
      ],
      subtotal: 160,
      totalDiscount: 20,
      taxSummary: [],
      totalTax: 8,
      grandTotal: 168,
      payments: [{ paymentMode: 'cash', amountPaid: 168 }],
    };

    const payload = mapper.map(bill);

    expect(payload.header?.storeName).toBe('Test Store');
    expect(payload.items).toHaveLength(1);
    expect(payload.items[0].name).toBe('Product A');
    expect(payload.totals?.grandTotal).toBe(168);
  });
});
