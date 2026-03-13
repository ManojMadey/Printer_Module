import { PrinterService, PrinterDevice, RetailReceiptMapper, DinoReceiptMapper } from '../../src/index';
import { RetailBillData } from '../../src/mapper/retail/retail-models';
import { DinoBillingDetails } from '../../src/mapper/dino/dino-models';

export class PrinterViewModel {
  async discoverPrinters(service: PrinterService): Promise<PrinterDevice[]> {
    const printers = await service.discoverPrinters();
    if (printers.length > 0) {
      await service.connectPrinter(printers[0].id);
    }
    return printers;
  }

  async printRetailReceipt(service: PrinterService): Promise<void> {
    const connectedPrinter = await service.getConnectedPrinter();
    if (!connectedPrinter) throw new Error('No printer connected');

    const retailBill: RetailBillData = {
      billNumber: 'INV-001',
      billDate: new Date(),
      storeName: 'Nukkad Retail',
      storeAddress: '123 Main St',
      storePhone: '98765-43210',
      storeGstin: '27AAGCR5055K1ZO',
      cashierName: 'John Doe',
      items: [
        {
          itemCode: 'SKU-001',
          itemName: 'Coffee 250g',
          quantity: 2,
          unit: 'pcs',
          mrp: 450,
          sellingPrice: 400,
          discountAmount: 100,
          taxPercent: 5,
          taxAmount: 30,
          totalAmount: 830,
        },
      ],
      subtotal: 830,
      totalDiscount: 100,
      taxSummary: [{ taxName: 'CGST 5%', taxPercent: 5, taxableAmount: 600, taxAmount: 30 }],
      totalTax: 30,
      grandTotal: 860,
      payments: [{ paymentMode: 'cash', amountPaid: 860 }],
    };

    const mapper = new RetailReceiptMapper();
    const payload = mapper.map(retailBill);
    await service.printReceipt(connectedPrinter.id, payload);
  }

  async printDinoReceipt(service: PrinterService): Promise<void> {
    const connectedPrinter = await service.getConnectedPrinter();
    if (!connectedPrinter) throw new Error('No printer connected');

    const dinoBill: DinoBillingDetails = {
      billNumber: 'BON-001',
      billDate: new Date(),
      restaurantName: 'Dino Restaurant',
      restaurantAddress: '456 Food Lane',
      items: [
        {
          itemId: 'M1',
          itemName: 'Biryani',
          quantity: 2,
          rate: 350,
          amount: 700,
          taxPercent: 5,
          taxAmount: 35,
        },
      ],
      subtotal: 700,
      totalTax: 35,
      grandTotal: 735,
      amountPaid: 735,
    };

    const mapper = new DinoReceiptMapper();
    const payload = mapper.mapBill(dinoBill);
    await service.printReceipt(connectedPrinter.id, payload);
  }
}
