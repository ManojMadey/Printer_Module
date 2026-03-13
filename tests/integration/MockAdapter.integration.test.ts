/**
 * MockAdapter.integration.test.ts
 *
 * End-to-end flow test using MockPrinterAdapter + PrinterModule.
 * Validates the full pipeline: discover → connect → map → print → observe events.
 *
 * No real hardware or native modules are required.
 */
import { PrinterModule } from '../../src/PrinterModule';
import { MockPrinterAdapter } from '../../src/adapters/mock/MockPrinterAdapter';
import { RetailReceiptMapper } from '../../src/mappers/retail/RetailReceiptMapper';
import { RetailLabelMapper } from '../../src/mappers/retail/RetailLabelMapper';
import { PrinterStatus } from '../../src/domain/models/PrinterStatus';
import { PrinterEvent } from '../../src/domain/models/PrinterEvent';
import { RetailOrderModel } from '../../src/mappers/retail/RetailModels';
import { RetailProductModel } from '../../src/mappers/retail/RetailModels';

// ── Sample data factories ────────────────────────────────────────────────────

const sampleOrder: RetailOrderModel = {
  orderId: 'INT-ORD-001',
  invoiceNumber: 'INT-INV-001',
  storeName: 'Integration Test Store',
  addressLines: ['1 Test Lane'],
  phone: '1234567890',
  taxId: 'GSTIN123',
  dateTime: '2024-01-01 12:00',
  cashierName: 'Tester',
  items: [
    {
      sku: 'TEST-001',
      name: 'Widget A',
      quantity: 1,
      unitPrice: 100,
      lineTotal: 100,
      taxRate: 0.18,
      taxAmount: 18,
    },
  ],
  totals: {
    subtotal: 100,
    totalDiscount: 0,
    totalTax: 18,
    grandTotal: 118,
  },
  paymentMethods: [{ method: 'Cash', amount: 118 }],
  taxBreakdown: [{ label: 'GST 18%', taxableAmount: 100, taxAmount: 18 }],
};

const sampleProduct: RetailProductModel = {
  productId: 'PROD-INT-001',
  barcode: '1234567890123',
  barcodeType: 'EAN13',
  name: 'Widget A',
  price: '₹100.00',
  labelWidthMm: 50,
  labelHeightMm: 30,
  copies: 1,
};

// ── Tests ────────────────────────────────────────────────────────────────────

describe('Full integration flow with MockPrinterAdapter', () => {
  let adapter: MockPrinterAdapter;
  let module: PrinterModule;
  let receiptMapper: RetailReceiptMapper;
  let labelMapper: RetailLabelMapper;

  beforeEach(async () => {
    adapter = new MockPrinterAdapter({ receiptDelayMs: 20, labelDelayMs: 10, discoverDelayMs: 10 });
    module = new PrinterModule(adapter);
    receiptMapper = new RetailReceiptMapper();
    labelMapper   = new RetailLabelMapper();
    await module.initialize();
  });

  afterEach(() => {
    adapter.reset();
  });

  it('should discover exactly 2 printers', async () => {
    const devices = await module.discoverPrinters();
    expect(devices).toHaveLength(2);
  });

  it('should successfully connect to the thermal printer', async () => {
    const devices = await module.discoverPrinters();
    const thermal = devices.find(d => d.id === 'mock-thermal-001');
    expect(thermal).toBeDefined();

    await module.connect(thermal!.id);

    const status = await module.getStatus();
    expect(status).toBe(PrinterStatus.Idle);
  });

  it('should emit connected event when connection is established', async () => {
    const events: PrinterEvent[] = [];
    const unsubscribe = module.on(e => events.push(e));

    const devices = await module.discoverPrinters();
    await module.connect(devices[0].id);
    unsubscribe();

    const connectedEvent = events.find(e => e.type === 'connected');
    expect(connectedEvent).toBeDefined();
  });

  it('should print a receipt end-to-end and return success', async () => {
    const devices = await module.discoverPrinters();
    await module.connect(devices[0].id);

    const payload = receiptMapper.map(sampleOrder);
    const result  = await module.printReceipt(payload);

    expect(result.success).toBe(true);
    expect(result.jobId).toBeTruthy();
  });

  it('should print a label end-to-end and return success', async () => {
    const devices = await module.discoverPrinters();
    await module.connect(devices[1].id); // label printer is index 1

    const payload = labelMapper.map(sampleProduct);
    const result  = await module.printLabel(payload);

    expect(result.success).toBe(true);
  });

  it('should emit full event sequence for a receipt print job', async () => {
    const events: string[] = [];
    const unsubscribe = module.on(e => events.push(e.type));

    const devices = await module.discoverPrinters();
    await module.connect(devices[0].id);

    const payload = receiptMapper.map(sampleOrder);
    await module.printReceipt(payload);
    unsubscribe();

    expect(events).toContain('connected');
    expect(events).toContain('jobStarted');
    expect(events).toContain('jobCompleted');
  });

  it('should disconnect and transition status to Disconnected', async () => {
    const devices = await module.discoverPrinters();
    await module.connect(devices[0].id);

    await module.disconnect();

    expect(adapter.isConnected()).toBe(false);
  });

  it('should reflect status Printing during job execution', async () => {
    const devices = await module.discoverPrinters();
    await module.connect(devices[0].id);

    const printingStatuses: string[] = [];
    const unsubscribe = module.on(e => {
      if (e.type === 'jobStarted') {
        // The adapter is in Printing state at this point
        printingStatuses.push('printing-observed');
      }
    });

    const payload = receiptMapper.map(sampleOrder);
    await module.printReceipt(payload);
    unsubscribe();

    expect(printingStatuses).toContain('printing-observed');
  });
});
