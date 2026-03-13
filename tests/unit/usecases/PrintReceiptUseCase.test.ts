import { MockPrinterAdapter } from '../../../src/adapters/mock/MockPrinterAdapter';
import { PrintReceiptUseCase } from '../../../src/usecases/PrintReceiptUseCase';
import { PrinterError, PrinterErrorCode } from '../../../src/domain/models/PrinterError';
import { ReceiptPayload } from '../../../src/domain/models/ReceiptPayload';

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildValidPayload(overrides: Partial<ReceiptPayload> = {}): ReceiptPayload {
  return {
    header: {
      storeName: 'Test Store',
      dateTime: '2024-06-01 10:00',
      invoiceNumber: 'INV-001',
    },
    sections: [
      { type: 'text', content: 'Item A   x2   ₹100.00', align: 'left' },
      { type: 'divider' },
      { type: 'table', rows: [['Total', '₹100.00']] },
    ],
    footer: {
      message: 'Thank you!',
    },
    ...overrides,
  };
}

async function setupConnectedAdapter(): Promise<MockPrinterAdapter> {
  const adapter = new MockPrinterAdapter({ receiptDelayMs: 10 });
  await adapter.initialize();
  await adapter.connect('mock-thermal-001');
  return adapter;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('PrintReceiptUseCase', () => {
  it('should return a successful PrintResult for a valid payload', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintReceiptUseCase(adapter);

    const result = await useCase.execute(buildValidPayload());

    expect(result.success).toBe(true);
    expect(result.jobId).toBeTruthy();
    expect(result.durationMs).toBeGreaterThan(0);
  });

  it('should throw INVALID_PAYLOAD when storeName is missing', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintReceiptUseCase(adapter);

    const badPayload = buildValidPayload({
      header: { storeName: '', dateTime: '2024-01-01' },
    });

    await expect(useCase.execute(badPayload)).rejects.toThrow(PrinterError);

    try {
      await useCase.execute(badPayload);
    } catch (err) {
      expect((err as PrinterError).code).toBe(PrinterErrorCode.INVALID_PAYLOAD);
    }
  });

  it('should throw INVALID_PAYLOAD when sections is not an array', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintReceiptUseCase(adapter);

    // Force bad type to simulate malformed input
    const badPayload = {
      ...buildValidPayload(),
      sections: null,
    } as unknown as ReceiptPayload;

    await expect(useCase.execute(badPayload)).rejects.toMatchObject({
      code: PrinterErrorCode.INVALID_PAYLOAD,
    });
  });

  it('should throw NOT_CONNECTED when no device is connected', async () => {
    const adapter = new MockPrinterAdapter({ receiptDelayMs: 10 });
    await adapter.initialize();
    // Deliberately skip connect()
    const useCase = new PrintReceiptUseCase(adapter);

    await expect(useCase.execute(buildValidPayload())).rejects.toMatchObject({
      code: PrinterErrorCode.NOT_CONNECTED,
    });
  });

  it('should emit jobStarted and jobCompleted events during execution', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintReceiptUseCase(adapter);

    const events: string[] = [];
    const unsubscribe = adapter.observeEvents(e => events.push(e.type));

    await useCase.execute(buildValidPayload());
    unsubscribe();

    expect(events).toContain('jobStarted');
    expect(events).toContain('jobCompleted');
  });

  it('should record the call in the adapter callLog', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintReceiptUseCase(adapter);

    await useCase.execute(buildValidPayload());

    expect(adapter.callLog).toContain('printReceipt');
  });

  it('should throw PAPER_OUT when adapter simulates paper-out condition', async () => {
    const adapter = new MockPrinterAdapter({
      receiptDelayMs: 10,
      simulatePaperOut: true,
    });
    await adapter.initialize();
    await adapter.connect('mock-thermal-001');
    const useCase = new PrintReceiptUseCase(adapter);

    await expect(useCase.execute(buildValidPayload())).rejects.toMatchObject({
      code: PrinterErrorCode.PAPER_OUT,
    });
  });
});
