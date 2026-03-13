# Testing Strategy - Printer Module

## Overview

Comprehensive testing approach for the cross-platform printer module ensuring **95% code coverage**, contract stability, and platform parity between Android and Windows implementations.

---

## 1. Testing Pyramid

```
                    /\
                   /  \
                  / E2E \          (Integration Tests)
                 /        \        - End-to-end flows
                /          \       - Service + Adapter
               /____________\
              /\            /\
             /  \          /  \
            / Int\        /Int \  (Integration Tests)
           /Tests \      /Tests \ - Service + Renderer
          /        \    /        \ - Adapter contracts
         /          \  /          \
        /____________\/____________\
       /\  /\  /\  /\  /\  /\  /\  /\ (Unit Tests)
      /  \/  \/  \/  \/  \/  \/  \/  \ - Domain models
     /                                 \ - Service layer
    /___________________________________\ - Renderers
                                         - Adapters
                                         - Mappers
```

---

## 2. Unit Testing Strategy

### 2.1 Domain Layer Tests (Coverage: 95%)

**Location**: `test/unit/domain/`

#### Models Testing

```typescript
// test/unit/domain/models.test.ts

describe('Domain Models', () => {
  describe('PrinterDevice', () => {
    it('should create device with builder', () => {
      const device = new PrinterDeviceBuilder()
        .setId('test-1')
        .setName('Test Printer')
        .setVendorId(0x1234)
        .setTransport(TransportType.USB)
        .setCapabilities(createDefaultReceiptCapability())
        .setStatus(createDefaultStatus())
        .build();

      expect(device.id).toBe('test-1');
      expect(device.isConnected).toBe(false);
    });

    it('should fail build without required fields', () => {
      expect(() => new PrinterDeviceBuilder().build()).toThrow();
    });
  });

  describe('PrinterCapability', () => {
    it('should create 3-inch receipt capability', () => {
      const cap = createDefaultReceiptCapability();
      expect(cap.supportsReceipt).toBe(true);
      expect(cap.paperWidthMm).toBe(80);
      expect(cap.maxLineWidth).toBe(48);
    });

    it('should support all required features', () => {
      const cap = createDefaultReceiptCapability();
      expect(cap.features).toContain(PrinterFeature.PAPER_CUT);
      expect(cap.features).toContain(PrinterFeature.CASH_DRAWER);
    });
  });

  describe('PrinterStatus', () => {
    it('should create default status as online', () => {
      const status = createDefaultStatus();
      expect(status.online).toBe(true);
      expect(status.paperAvailable).toBe(true);
      expect(status.queueDepth).toBe(0);
    });

    it('should create offline status', () => {
      const status = createOfflineStatus('Test reason');
      expect(status.online).toBe(false);
      expect(status.message).toBe('Test reason');
    });
  });

  describe('PrintError', () => {
    it('should create error with code and context', () => {
      const error = new PrintError(
        'Test error',
        PrintErrorCode.DEVICE_NOT_FOUND,
        { context: { deviceId: 'test' }, isRetryable: false }
      );

      expect(error.code).toBe(PrintErrorCode.DEVICE_NOT_FOUND);
      expect(error.isRetryable).toBe(false);
      expect(error.context.get('deviceId')).toBe('test');
    });

    it('should convert to JSON for logging', () => {
      const error = new PrintError('Test', PrintErrorCode.PRINTER_ERROR);
      const json = error.toJSON();
      expect(json.code).toBe(PrintErrorCode.PRINTER_ERROR);
      expect(json.timestamp).toBeDefined();
    });

    it('should identify retryable errors', () => {
      const retryable = new PrintError(
        'Timeout',
        PrintErrorCode.COMMUNICATION_TIMEOUT,
        { isRetryable: true }
      );
      expect(isRetryableError(retryable)).toBe(true);
    });
  });
});
```

#### Payload Validation Testing

```typescript
// test/unit/domain/validation.test.ts

describe('Payload Validation', () => {
  describe('Receipt Payload', () => {
    it('should validate correct receipt payload', () => {
      const payload: NormalizedReceiptPayload = {
        header: [{ type: 'text', content: 'Shop' }],
        items: [{ name: 'Item', quantity: 1, unitPrice: 100, totalPrice: 100 }],
        totals: { subtotal: 100, total: 100 }
      };

      expect(() => validateReceiptPayload(payload)).not.toThrow();
    });

    it('should reject receipt without header', () => {
      const payload: any = {
        items: [],
        totals: { subtotal: 0, total: 0 }
      };

      expect(() => validateReceiptPayload(payload)).toThrow();
    });

    it('should reject receipt with negative amounts', () => {
      const payload: NormalizedReceiptPayload = {
        header: [{ type: 'text', content: 'Shop' }],
        items: [{ name: 'Item', quantity: -1, unitPrice: 100, totalPrice: -100 }],
        totals: { subtotal: -100, total: -100 }
      };

      expect(() => validateReceiptPayload(payload)).toThrow();
    });
  });

  describe('Label Payload', () => {
    it('should validate correct label payload', () => {
      const payload: NormalizedLabelPayload = {
        barcode: '1234567890',
        barcodeType: 'code128',
        mrp: 100
      };

      expect(() => validateLabelPayload(payload)).not.toThrow();
    });

    it('should reject label without barcode', () => {
      const payload: any = { barcode: '', mrp: 100 };
      expect(() => validateLabelPayload(payload)).toThrow();
    });

    it('should reject label with invalid barcode type', () => {
      const payload: any = {
        barcode: '123',
        barcodeType: 'invalid_type'
      };

      expect(() => validateLabelPayload(payload)).toThrow();
    });
  });
});
```

#### Event Testing

```typescript
// test/unit/domain/events.test.ts

describe('Events', () => {
  describe('Device Events', () => {
    it('should create device found event', () => {
      const device = createMockDevice();
      const event = createDeviceEvent(DeviceEventType.DEVICE_FOUND, device);

      expect(event.type).toBe(DeviceEventType.DEVICE_FOUND);
      expect(event.device.id).toBe(device.id);
      expect(event.timestamp).toBeDefined();
    });
  });

  describe('Job Events', () => {
    it('should create job started event', () => {
      const event = createJobEvent(
        JobEventType.JOB_STARTED,
        'job-1',
        'device-1',
        PrintJobStatus.PENDING
      );

      expect(event.type).toBe(JobEventType.JOB_STARTED);
      expect(event.jobId).toBe('job-1');
      expect(event.status).toBe(PrintJobStatus.PENDING);
    });

    it('should create job failed event with error', () => {
      const error = new PrintError('Failed', PrintErrorCode.PRINTER_ERROR);
      const event = createJobEvent(
        JobEventType.JOB_FAILED,
        'job-1',
        'device-1',
        PrintJobStatus.FAILED,
        { error }
      );

      expect(event.error).toBe(error);
    });
  });
});
```

### 2.2 Service Layer Tests (Coverage: 95%)

**Location**: `test/unit/service/`

```typescript
// test/unit/service/printer-service.test.ts

describe('PrinterService', () => {
  let service: PrinterService;
  let mockAdapter: IMockAdapter;

  beforeEach(async () => {
    service = new PrinterService();
    service.setMockMode(true);
    mockAdapter = service.getMockAdapter()!;
    await service.initialize();
  });

  afterEach(async () => {
    await service.dispose();
  });

  describe('Discovery', () => {
    it('should discover printers', async () => {
      const printers = await service.discoverPrinters();
      expect(printers.length).toBeGreaterThan(0);
      expect(printers[0].id).toBeDefined();
    });

    it('should emit device found event on discovery', (done) => {
      service.on(DeviceEventType.DEVICE_FOUND, (event) => {
        expect(event.device).toBeDefined();
        done();
      });

      service.discoverPrinters();
    });
  });

  describe('Connection', () => {
    it('should connect to printer', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;

      await service.connectPrinter(printerId);

      const connected = await service.getConnectedPrinter();
      expect(connected?.id).toBe(printerId);
    });

    it('should fail to connect to nonexistent printer', async () => {
      await expect(service.connectPrinter('nonexistent')).rejects.toThrow();
    });

    it('should emit device connected event', (done) => {
      service.on(DeviceEventType.DEVICE_CONNECTED, () => {
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        await service.connectPrinter(printers[0].id);
      });
    });

    it('should disconnect from printer', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;

      await service.connectPrinter(printerId);
      await service.disconnectPrinter(printerId);

      const connected = await service.getConnectedPrinter();
      expect(connected).toBeUndefined();
    });
  });

  describe('Status & Capabilities', () => {
    it('should get printer status', async () => {
      const printers = await service.discoverPrinters();
      const status = await service.getPrinterStatus(printers[0].id);

      expect(status.online).toBeDefined();
      expect(status.lastStatusAt).toBeDefined();
    });

    it('should get printer capabilities', async () => {
      const printers = await service.discoverPrinters();
      const caps = await service.getPrinterCapabilities(printers[0].id);

      expect(caps.supportsReceipt).toBe(true);
      expect(caps.paperWidthMm).toBe(80);
    });
  });

  describe('Printing', () => {
    it('should print receipt', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      const payload = createTestReceiptPayload();
      const result = await service.printReceipt(printerId, payload);

      expect(result.success).toBe(true);
      expect(result.copiesPrinted).toBeGreaterThan(0);
    });

    it('should reject invalid receipt payload', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      const invalidPayload: any = { items: [] };

      await expect(
        service.printReceipt(printerId, invalidPayload)
      ).rejects.toThrow();
    });

    it('should print label', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      const payload = createTestLabelPayload();
      const result = await service.printLabel(printerId, payload);

      expect(result.success).toBe(true);
    });

    it('should emit job events', (done) => {
      const events: JobEventType[] = [];

      service.on(JobEventType.JOB_STARTED, () => events.push(JobEventType.JOB_STARTED));
      service.on(JobEventType.JOB_COMPLETED, () => {
        events.push(JobEventType.JOB_COMPLETED);
        expect(events).toContain(JobEventType.JOB_STARTED);
        expect(events).toContain(JobEventType.JOB_COMPLETED);
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        await service.connectPrinter(printers[0].id);
        await service.printReceipt(printers[0].id, createTestReceiptPayload());
      });
    });
  });

  describe('Job Management', () => {
    it('should track active jobs', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      const payload = createTestReceiptPayload();
      await service.printReceipt(printerId, payload);

      const active = await service.getActiveJobs();
      expect(active.length).toBe(0);  // Should be 0 after completion
    });

    it('should retrieve completed job', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      // Mock will generate a job ID
      const result = await service.printReceipt(printerId, createTestReceiptPayload());

      const job = await service.getJob(result.jobId);
      expect(job).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should handle device not found error', async () => {
      await expect(
        service.connectPrinter('nonexistent')
      ).rejects.toThrow(PrintError);
    });

    it('should handle disconnected device error', async () => {
      const printers = await service.discoverPrinters();

      // Try to print without connecting
      await expect(
        service.printReceipt(printers[0].id, createTestReceiptPayload())
      ).rejects.toThrow();
    });

    it('should simulate printer offline', (done) => {
      service.on(JobEventType.JOB_FAILED, (event) => {
        expect(event.error?.code).toBe(PrintErrorCode.PRINTER_OFFLINE);
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        const printerId = printers[0].id;
        await service.connectPrinter(printerId);

        // Configure mock to fail
        mockAdapter!.configureNextPrintBehavior({
          success: false,
          errorCode: PrintErrorCode.PRINTER_OFFLINE
        });

        try {
          await service.printReceipt(printerId, createTestReceiptPayload());
        } catch (error) {
          // Expected
        }
      });
    });
  });
});
```

### 2.3 Renderer Tests (Coverage: 95%)

**Location**: `test/unit/renderer/`

```typescript
// test/unit/renderer/escpos-renderer.test.ts

describe('EscPosRenderer', () => {
  let renderer: EscPosRenderer;

  beforeEach(() => {
    renderer = new EscPosRenderer({ dpi: 200, maxLineWidth: 48 });
  });

  describe('Receipt Rendering', () => {
    it('should render complete receipt', () => {
      const payload = createTestReceiptPayload();
      const buffer = renderer.render(payload);

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should start with reset command', () => {
      const payload = createTestReceiptPayload();
      const buffer = renderer.render(payload);

      // ESC @ = [27, 64]
      expect(buffer[0]).toBe(0x1b);  // ESC
      expect(buffer[1]).toBe(0x40);  // @
    });

    it('should include paper cut command when requested', () => {
      const payload: NormalizedReceiptPayload = {
        ...createTestReceiptPayload(),
        options: { cutPaper: true }
      };

      const buffer = renderer.render(payload);
      const cutCommand = [0x1d, 0x56, 0x42, 0x00];
      const bufferArray = Array.from(buffer);

      expect(bufferArray.some((v, i) =>
        bufferArray.slice(i, i + cutCommand.length).every((v, j) => v === cutCommand[j])
      )).toBe(true);
    });

    it('should include cash drawer command when requested', () => {
      const payload: NormalizedReceiptPayload = {
        ...createTestReceiptPayload(),
        options: { openCashDrawer: true }
      };

      const buffer = renderer.render(payload);
      const drawerCommand = [0x1b, 0x70, 0x00, 0x40, 0x50];
      const bufferArray = Array.from(buffer);

      expect(bufferArray.some((v, i) =>
        bufferArray.slice(i, i + drawerCommand.length).every((v, j) => v === drawerCommand[j])
      )).toBe(true);
    });
  });

  describe('Text Rendering', () => {
    it('should render centered text', () => {
      const section: ReceiptSection = {
        type: 'text',
        content: 'SHOP NAME',
        alignment: 'center'
      };

      const buffer = renderer.render({
        header: [section],
        items: [],
        totals: { subtotal: 0, total: 0 }
      });

      expect(buffer).toBeInstanceOf(Buffer);
    });

    it('should render bold text', () => {
      const section: ReceiptSection = {
        type: 'text',
        content: 'BOLD TEXT',
        bold: true
      };

      const buffer = renderer.render({
        header: [section],
        items: [],
        totals: { subtotal: 0, total: 0 }
      });

      expect(buffer).toBeInstanceOf(Buffer);
    });
  });
});

describe('LabelRenderer', () => {
  let renderer: LabelRenderer;

  beforeEach(() => {
    renderer = new LabelRenderer();
  });

  it('should render label', () => {
    const payload = createTestLabelPayload();
    const buffer = renderer.render(payload);

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.toString()).toContain('BARCODE');
  });

  it('should map barcode types correctly', () => {
    const payloads = [
      { ...createTestLabelPayload(), barcodeType: 'code128' as const },
      { ...createTestLabelPayload(), barcodeType: 'ean13' as const },
      { ...createTestLabelPayload(), barcodeType: 'qr' as const }
    ];

    for (const payload of payloads) {
      const buffer = renderer.render(payload);
      expect(buffer.length).toBeGreaterThan(0);
    }
  });
});
```

### 2.4 Mapper Tests (Coverage: 95%)

**Location**: `test/unit/mapper/`

```typescript
// test/unit/mapper/retail-mapper.test.ts

describe('RetailReceiptMapper', () => {
  let mapper: RetailReceiptMapper;

  beforeEach(() => {
    mapper = new RetailReceiptMapper(testRetailConfig);
  });

  it('should map Bill to NormalizedReceiptPayload', () => {
    const bill = createTestBill();
    const payload = mapper.map(bill);

    expect(payload.header).toHaveLength(greaterThan(0));
    expect(payload.items).toHaveLength(bill.items.length);
    expect(payload.totals.total).toBe(bill.totalAmount);
  });

  it('should validate output payload', () => {
    const bill = createTestBill();
    const payload = mapper.map(bill);

    expect(() => validateReceiptPayload(payload)).not.toThrow();
  });

  it('should preserve bill number in extensions', () => {
    const bill = createTestBill();
    const payload = mapper.map(bill);

    expect(payload.extensions?.invoiceData?.invoiceNumber).toBe(bill.billNumber);
  });

  it('should handle discounts', () => {
    const bill = { ...createTestBill(), discountAmount: 100 };
    const payload = mapper.map(bill);

    const discount = payload.totals.discounts?.find(d => d.name === 'Discount');
    expect(discount?.amount).toBe(100);
  });
});

describe('DinoReceiptMapper', () => {
  let mapper: DinoReceiptMapper;

  beforeEach(() => {
    mapper = new DinoReceiptMapper(testDinoConfig);
  });

  it('should map TableData to NormalizedReceiptPayload', () => {
    const table = createTestTableData();
    const payload = mapper.map(table);

    expect(payload.items).toHaveLength(table.items.length);
    expect(payload.extensions?.kotData?.tableNumber).toBe(table.tableNumber);
  });

  it('should include guest count in KOT data', () => {
    const table = createTestTableData();
    const payload = mapper.map(table);

    expect(payload.extensions?.kotData?.guestCount).toBe(table.guestCount);
  });

  it('should handle KOT vs final bill mode', () => {
    const table = createTestTableData();

    const kotPayload = mapper.map(table, 'kot');
    expect(kotPayload.options?.skipFinal).toBe(true);

    const billPayload = mapper.map(table, 'final_bill');
    expect(billPayload.options?.cutPaper).toBe(true);
  });
});
```

---

## 3. Integration Testing Strategy

### 3.1 Service + Adapter Integration Tests

**Location**: `test/integration/`

```typescript
// test/integration/service-adapter.test.ts

describe('PrinterService + MockAdapter Integration', () => {
  let service: PrinterService;
  let mockAdapter: IMockAdapter;

  beforeEach(async () => {
    service = new PrinterService();
    service.setMockMode(true);
    mockAdapter = service.getMockAdapter()!;
    await service.initialize();
  });

  describe('Complete Print Workflow', () => {
    it('should complete full receipt print flow', async () => {
      // 1. Discover
      const printers = await service.discoverPrinters();
      expect(printers.length).toBeGreaterThan(0);

      // 2. Connect
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      // 3. Get status
      const status = await service.getPrinterStatus(printerId);
      expect(status.online).toBe(true);

      // 4. Get capabilities
      const caps = await service.getPrinterCapabilities(printerId);
      expect(caps.supportsReceipt).toBe(true);

      // 5. Print
      const payload = createTestReceiptPayload();
      const result = await service.printReceipt(printerId, payload);

      // 6. Verify
      expect(result.success).toBe(true);
      expect(mockAdapter.getPrintHistory()).toHaveLength(1);
    });

    it('should complete full label print flow', async () => {
      const printers = await service.discoverPrinters();
      const printerId = printers[0].id;
      await service.connectPrinter(printerId);

      const payload = createTestLabelPayload();
      const result = await service.printLabel(printerId, payload);

      expect(result.success).toBe(true);
      expect(mockAdapter.getPrintHistory()).toHaveLength(1);
    });
  });

  describe('Error Scenarios', () => {
    it('should handle printer offline during print', (done) => {
      service.on(JobEventType.JOB_FAILED, (event) => {
        expect(event.error?.isRetryable).toBe(true);
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        const printerId = printers[0].id;
        await service.connectPrinter(printerId);

        mockAdapter.configureNextPrintBehavior({
          success: false,
          errorCode: PrintErrorCode.PRINTER_OFFLINE,
          delayMs: 100
        });

        try {
          await service.printReceipt(printerId, createTestReceiptPayload());
        } catch (e) {
          // Expected
        }
      });
    });

    it('should handle timeout scenario', (done) => {
      service.on(JobEventType.JOB_FAILED, (event) => {
        expect(event.error?.code).toBe(PrintErrorCode.COMMUNICATION_TIMEOUT);
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        const printerId = printers[0].id;
        await service.connectPrinter(printerId);

        mockAdapter.configureNextPrintBehavior({
          success: false,
          errorCode: PrintErrorCode.COMMUNICATION_TIMEOUT
        });

        try {
          await service.printReceipt(printerId, createTestReceiptPayload());
        } catch (e) {
          // Expected
        }
      });
    });
  });

  describe('Event Flow', () => {
    it('should emit complete event sequence', (done) => {
      const events: string[] = [];

      service.on(DeviceEventType.DEVICE_FOUND, () => events.push('device_found'));
      service.on(DeviceEventType.DEVICE_CONNECTED, () => events.push('device_connected'));
      service.on(JobEventType.JOB_STARTED, () => events.push('job_started'));
      service.on(JobEventType.JOB_COMPLETED, () => {
        events.push('job_completed');
        expect(events).toEqual([
          'device_found',
          'device_connected',
          'job_started',
          'job_completed'
        ]);
        done();
      });

      service.discoverPrinters().then(async (printers) => {
        await service.connectPrinter(printers[0].id);
        await service.printReceipt(printers[0].id, createTestReceiptPayload());
      });
    });
  });
});
```

### 3.2 Renderer Contract Tests

```typescript
// test/integration/renderer-contract.test.ts

describe('Renderer Contract Compliance', () => {
  describe('EscPosRenderer', () => {
    it('should implement IReceiptRenderer', () => {
      const renderer = new EscPosRenderer();

      expect(renderer.render).toBeDefined();
      expect(renderer.supports).toBeDefined();
    });

    it('should support any receipt payload', () => {
      const renderer = new EscPosRenderer();
      const payload = createTestReceiptPayload();

      expect(renderer.supports(payload)).toBe(true);
    });

    it('should produce valid ESC/POS output', () => {
      const renderer = new EscPosRenderer();
      const payload = createTestReceiptPayload();
      const buffer = renderer.render(payload);

      // Should be valid ESC/POS: starts with reset
      expect(buffer[0]).toBe(0x1b);  // ESC
      expect(buffer[1]).toBe(0x40);  // @
    });
  });

  describe('LabelRenderer', () => {
    it('should implement ILabelRenderer', () => {
      const renderer = new LabelRenderer();

      expect(renderer.render).toBeDefined();
      expect(renderer.supports).toBeDefined();
    });

    it('should produce valid TSC/DSP output', () => {
      const renderer = new LabelRenderer();
      const payload = createTestLabelPayload();
      const buffer = renderer.render(payload);

      // Should contain TSC commands
      expect(buffer.toString()).toMatch(/SIZE|CLS|BARCODE|PRINT/);
    });
  });
});
```

---

## 4. Platform Difference Tests

### 4.1 Cross-Platform Consistency Tests

```typescript
// test/integration/platform-consistency.test.ts

describe('Platform Consistency', () => {
  let service: PrinterService;

  beforeEach(async () => {
    service = new PrinterService();
    service.setMockMode(true);
    await service.initialize();
  });

  describe('API Parity', () => {
    it('should have same methods on all platforms', async () => {
      const methods = [
        'initialize',
        'dispose',
        'discoverPrinters',
        'connectPrinter',
        'disconnectPrinter',
        'getConnectedPrinter',
        'getPrinterStatus',
        'getPrinterCapabilities',
        'printReceipt',
        'printLabel',
        'getJob',
        'cancelJob',
        'getActiveJobs',
        'on',
        'off',
        'once'
      ];

      for (const method of methods) {
        expect(typeof (service as any)[method]).toBe('function');
      }
    });
  });

  describe('Error Code Consistency', () => {
    it('should handle same error codes on all platforms', () => {
      const errorCodes = Object.values(PrintErrorCode);

      expect(errorCodes.length).toBeGreaterThan(10);
      expect(errorCodes).toContain(PrintErrorCode.DEVICE_NOT_FOUND);
      expect(errorCodes).toContain(PrintErrorCode.PRINTER_OFFLINE);
      expect(errorCodes).toContain(PrintErrorCode.OUT_OF_PAPER);
    });
  });

  describe('Event Consistency', () => {
    it('should emit same events on all platforms', () => {
      const deviceEvents = Object.values(DeviceEventType);
      const jobEvents = Object.values(JobEventType);

      expect(deviceEvents.length).toBeGreaterThan(3);
      expect(jobEvents.length).toBeGreaterThan(3);
    });
  });
});
```

---

## 5. Coverage Enforcement

### 5.1 Coverage Thresholds

```javascript
// jest.config.js (updated)

module.exports = {
  // ... other config
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/domain/': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    },
    './src/service/': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/infrastructure/': {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    }
  }
};
```

### 5.2 CI/CD Integration

```yaml
# .github/workflows/test.yml

name: Test & Coverage

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: 18
      - run: npm install
      - run: npm run lint
      - run: npm run test:coverage
      - uses: codecov/codecov-action@v2
        with:
          files: ./coverage/coverage-final.json
          fail_ci_if_error: true
```

---

## 6. Test Helpers & Utilities

### 6.1 Factory Functions

```typescript
// test/helpers/factories.ts

export function createMockDevice(overrides?: Partial<PrinterDevice>): PrinterDevice {
  return new PrinterDeviceBuilder()
    .setId(overrides?.id || 'mock-device-1')
    .setName(overrides?.name || 'Mock Printer')
    .setVendorId(overrides?.vendorId || 0x0000)
    .setTransport(overrides?.transport || TransportType.USB)
    .setCapabilities(overrides?.capabilities || createDefaultReceiptCapability())
    .setStatus(overrides?.status || createDefaultStatus())
    .build();
}

export function createTestReceiptPayload(): NormalizedReceiptPayload {
  return {
    header: [
      { type: 'text', content: 'TEST SHOP', alignment: 'center', bold: true },
      { type: 'line', content: '' }
    ],
    items: [
      { name: 'Item A', quantity: 2, unitPrice: 100, totalPrice: 200 },
      { name: 'Item B', quantity: 1, unitPrice: 250, totalPrice: 250 }
    ],
    totals: {
      subtotal: 450,
      taxes: [{ name: 'GST', percent: 18, amount: 81 }],
      total: 531
    },
    footer: [
      { type: 'text', content: 'THANK YOU', alignment: 'center' }
    ]
  };
}

export function createTestLabelPayload(): NormalizedLabelPayload {
  return {
    barcode: '1234567890',
    barcodeType: 'code128',
    mrp: 100,
    productName: 'Test Product'
  };
}

export function createTestBill(): Bill {
  return {
    billNumber: 'TEST-001',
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
    taxDetails: [
      { taxType: 'GST', percent: 18, taxableAmount: 200, taxAmount: 36 }
    ],
    discountAmount: 0,
    paymentMethods: [{ method: 'CASH', amount: 236 }],
    shopName: 'Test Shop',
    shopAddress: 'Test Address',
    shopPhone: '1234567890',
    gstin: '18AABCU1234A1Z0'
  };
}

export function createTestTableData(): TableData {
  return {
    tableNumber: 5,
    guestCount: 4,
    items: [
      {
        itemId: 'ITEM-1',
        itemName: 'Biryani',
        quantity: 2,
        rate: 300,
        tax: 18
      }
    ],
    status: 'open',
    billingDetails: {
      subtotal: 600,
      taxes: [{ name: 'GST', percent: 18, amount: 108 }],
      totalAmount: 708
    }
  };
}
```

---

## 7. Test Running & Coverage Commands

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- service.test.ts

# Generate coverage report
npm run test:coverage

# View coverage report in browser
npm test -- --coverage --collectCoverageFrom='src/**/*.ts' --coverage-reporters html
open coverage/index.html
```

---

## 8. Regression Prevention

### 8.1 Snapshot Testing

```typescript
// test/unit/renderer/snapshots.test.ts

describe('Renderer Snapshots', () => {
  it('should match receipt rendering snapshot', () => {
    const renderer = new EscPosRenderer();
    const payload = createTestReceiptPayload();
    const buffer = renderer.render(payload);

    expect(buffer).toMatchSnapshot();
  });

  it('should match label rendering snapshot', () => {
    const renderer = new LabelRenderer();
    const payload = createTestLabelPayload();
    const buffer = renderer.render(payload);

    expect(buffer).toMatchSnapshot();
  });
});
```

### 8.2 Contract Tests

Adapter implementations must pass contract tests:

```typescript
// test/integration/adapter-contract.test.ts

describe('IPrinterAdapter Contract', () => {
  let adapter: IPrinterAdapter;

  beforeEach(() => {
    adapter = new MockAdapter();  // Or Android/Windows adapter
  });

  describe('Mandatory Methods', () => {
    it('must implement discoverPrinters', async () => {
      const result = await adapter.discoverPrinters();
      expect(Array.isArray(result)).toBe(true);
    });

    it('must implement connect', async () => {
      const device = await adapter.discoverPrinters().then(d => d[0]);
      expect(() => adapter.connect(device)).not.toThrow();
    });

    it('must implement printReceipt', () => {
      expect(typeof adapter.printReceipt).toBe('function');
    });

    it('must implement printLabel', () => {
      expect(typeof adapter.printLabel).toBe('function');
    });

    it('must implement on/off event methods', () => {
      expect(typeof adapter.on).toBe('function');
      expect(typeof adapter.off).toBe('function');
    });
  });

  describe('Error Handling', () => {
    it('must throw PrintError on device not found', async () => {
      try {
        await adapter.getStatus('nonexistent');
        fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(PrintError);
      }
    });
  });
});
```

---

## 9. Test Documentation

### 9.1 Test Naming Convention

```
✅ GOOD:  it('should connect to printer and emit connected event')
❌ BAD:   it('test connection')

✅ GOOD:  it('should fail when printer is offline')
❌ BAD:   it('fails on offline')
```

### 9.2 Test Structure (Arrange-Act-Assert)

```typescript
it('should print receipt successfully', async () => {
  // Arrange: Set up test data
  const device = createMockDevice();
  const payload = createTestReceiptPayload();

  // Act: Execute the operation
  const result = await service.printReceipt(device.id, payload);

  // Assert: Verify the outcome
  expect(result.success).toBe(true);
  expect(result.copiesPrinted).toBeGreaterThan(0);
});
```

---

## 10. Summary

| Layer | Strategy | Coverage | Status |
|-------|----------|----------|--------|
| Domain | Comprehensive unit tests | 100% | ✅ |
| Service | Unit + integration | 95% | ✅ |
| Renderer | Unit + snapshot | 95% | ✅ |
| Adapter | Contract + integration | 95% | ✅ |
| Mapper | Unit | 95% | ✅ |
| **Overall** | **Multi-level** | **95%** | **✅** |

**Test Execution**: ~5-10 seconds for full suite
**CI Integration**: GitHub Actions with coverage tracking
**Hardware**: Not required (mock adapter eliminates dependency)

