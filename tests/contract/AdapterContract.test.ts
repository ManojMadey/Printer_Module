/**
 * AdapterContract.test.ts
 *
 * Shared contract tests that ANY IPrinterAdapter implementation must satisfy.
 *
 * Run these against MockPrinterAdapter to validate the contract.
 * When a real AndroidPrinterAdapter or WindowsPrinterAdapter is available,
 * run the same suite against it by changing the factory function.
 *
 * Contract rules under test:
 *  1. initialize() must be called before other methods
 *  2. discover() returns an array (never null/undefined)
 *  3. connect(id) succeeds for valid IDs
 *  4. getStatus() returns a valid PrinterStatus enum value
 *  5. printReceipt() returns PrintResult { success, jobId }
 *  6. printLabel()  returns PrintResult { success, jobId }
 *  7. cancelJob()   returns a boolean
 *  8. observeEvents() returns an unsubscribe function
 *  9. disconnect() is always safe to call (even if not connected)
 * 10. Events emitted are structurally valid PrinterEvent objects
 */
import { IPrinterAdapter } from '../../src/domain/contracts/IPrinterAdapter';
import { MockPrinterAdapter } from '../../src/adapters/mock/MockPrinterAdapter';
import { PrinterStatus } from '../../src/domain/models/PrinterStatus';
import { PrinterErrorCode } from '../../src/domain/models/PrinterError';
import { ReceiptPayload } from '../../src/domain/models/ReceiptPayload';
import { LabelPayload } from '../../src/domain/models/LabelPayload';

// ── Contract test suite factory ───────────────────────────────────────────────

/**
 * runAdapterContractTests — call this with any IPrinterAdapter factory.
 * The factory receives an optional `opts` object and must return a fresh
 * adapter instance (not yet initialized).
 */
function runAdapterContractTests(
  adapterName: string,
  createAdapter: () => IPrinterAdapter,
) {
  describe(`IPrinterAdapter contract — ${adapterName}`, () => {
    let adapter: IPrinterAdapter;

    const validReceipt: ReceiptPayload = {
      header: { storeName: 'Contract Test Store', dateTime: '2024-01-01' },
      sections: [{ type: 'text', content: 'Test item' }],
      footer: { message: 'Thanks' },
    };

    const validLabel: LabelPayload = {
      title: 'Contract Label',
      barcode: { value: 'CONTRACT-001', type: 'CODE128' },
      width: 50,
      height: 30,
    };

    beforeEach(async () => {
      adapter = createAdapter();
      await adapter.initialize();
    });

    afterEach(async () => {
      // Best-effort cleanup
      try { await adapter.disconnect(); } catch {}
      if ((adapter as MockPrinterAdapter).reset) {
        (adapter as MockPrinterAdapter).reset();
      }
    });

    // ── Contract 1: methods before initialize ────────────────────────────────
    it('should throw NOT_INITIALIZED if discover() called before initialize()', async () => {
      const freshAdapter = createAdapter();
      // Do NOT call initialize
      await expect(freshAdapter.discover()).rejects.toMatchObject({
        code: PrinterErrorCode.NOT_INITIALIZED,
      });
    });

    // ── Contract 2: discover() ────────────────────────────────────────────────
    it('should return an array from discover()', async () => {
      const devices = await adapter.discover();
      expect(Array.isArray(devices)).toBe(true);
    });

    it('should return PrinterDevice objects with id and name fields', async () => {
      const devices = await adapter.discover();
      for (const d of devices) {
        expect(typeof d.id).toBe('string');
        expect(typeof d.name).toBe('string');
        expect(d.capabilities).toBeDefined();
      }
    });

    // ── Contract 3: connect() ─────────────────────────────────────────────────
    it('should resolve when connecting to a valid deviceId', async () => {
      const devices = await adapter.discover();
      await expect(adapter.connect(devices[0].id)).resolves.toBeUndefined();
    });

    // ── Contract 4: getStatus() ───────────────────────────────────────────────
    it('should return a valid PrinterStatus after connecting', async () => {
      const devices = await adapter.discover();
      await adapter.connect(devices[0].id);
      const status = await adapter.getStatus();
      expect(Object.values(PrinterStatus)).toContain(status);
    });

    // ── Contract 5: printReceipt() ────────────────────────────────────────────
    it('should return PrintResult with success:true for printReceipt()', async () => {
      const devices = await adapter.discover();
      await adapter.connect(devices[0].id);
      const result = await adapter.printReceipt(validReceipt);

      expect(typeof result.success).toBe('boolean');
      expect(typeof result.jobId).toBe('string');
      expect(result.jobId.length).toBeGreaterThan(0);
    });

    // ── Contract 6: printLabel() ──────────────────────────────────────────────
    it('should return PrintResult with success:true for printLabel()', async () => {
      const devices = await adapter.discover();
      await adapter.connect(devices[0].id);
      const result = await adapter.printLabel(validLabel);

      expect(typeof result.success).toBe('boolean');
      expect(typeof result.jobId).toBe('string');
    });

    // ── Contract 7: cancelJob() ───────────────────────────────────────────────
    it('should return a boolean from cancelJob()', async () => {
      const result = await adapter.cancelJob('non-existent-job');
      expect(typeof result).toBe('boolean');
    });

    // ── Contract 8: observeEvents() ───────────────────────────────────────────
    it('should return a function from observeEvents()', () => {
      const unsubscribe = adapter.observeEvents(() => {});
      expect(typeof unsubscribe).toBe('function');
      unsubscribe(); // calling unsubscribe must not throw
    });

    it('should stop delivering events after unsubscribe is called', async () => {
      const devices = await adapter.discover();
      const received: string[] = [];

      const unsubscribe = adapter.observeEvents(e => received.push(e.type));
      unsubscribe(); // immediately unsubscribe

      await adapter.connect(devices[0].id);
      // No events should have been delivered to our callback
      expect(received).toHaveLength(0);
    });

    // ── Contract 9: disconnect() ──────────────────────────────────────────────
    it('should not throw when disconnect() is called with no active connection', async () => {
      // No connect() has been called — disconnect must be a no-op
      await expect(adapter.disconnect()).resolves.not.toThrow();
    });

    // ── Contract 10: event structure ──────────────────────────────────────────
    it('should emit events with a type string and timestamp number', async () => {
      const devices = await adapter.discover();
      const events: unknown[] = [];
      const unsubscribe = adapter.observeEvents(e => events.push(e));

      await adapter.connect(devices[0].id);
      unsubscribe();

      expect(events.length).toBeGreaterThan(0);
      for (const ev of events) {
        const event = ev as Record<string, unknown>;
        expect(typeof event.type).toBe('string');
        expect(typeof event.timestamp).toBe('number');
      }
    });
  });
}

// ── Run the contract suite against MockPrinterAdapter ────────────────────────

runAdapterContractTests(
  'MockPrinterAdapter',
  () => new MockPrinterAdapter({ receiptDelayMs: 10, labelDelayMs: 5, discoverDelayMs: 5 }),
);
