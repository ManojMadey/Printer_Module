import { MockPrinterAdapter } from '../../../src/adapters/mock/MockPrinterAdapter';
import { PrintLabelUseCase } from '../../../src/usecases/PrintLabelUseCase';
import { PrinterError, PrinterErrorCode } from '../../../src/domain/models/PrinterError';
import { LabelPayload } from '../../../src/domain/models/LabelPayload';

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildValidLabel(overrides: Partial<LabelPayload> = {}): LabelPayload {
  return {
    title: 'Amul Butter 500g',
    barcode: { value: '8901063000017', type: 'EAN13', showText: true },
    subText: '500g Pack',
    price: '₹245.00',
    width: 50,
    height: 30,
    copies: 1,
    ...overrides,
  };
}

async function setupConnectedAdapter(): Promise<MockPrinterAdapter> {
  const adapter = new MockPrinterAdapter({ labelDelayMs: 10 });
  await adapter.initialize();
  await adapter.connect('mock-label-001');
  return adapter;
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('PrintLabelUseCase', () => {
  it('should return a successful PrintResult for a valid label payload', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    const result = await useCase.execute(buildValidLabel());

    expect(result.success).toBe(true);
    expect(result.jobId).toBeTruthy();
  });

  it('should return pagesPrinted equal to copies count', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    const result = await useCase.execute(buildValidLabel({ copies: 3 }));

    expect(result.pagesPrinted).toBe(3);
  });

  it('should throw INVALID_PAYLOAD when title is empty', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    await expect(useCase.execute(buildValidLabel({ title: '' }))).rejects.toMatchObject({
      code: PrinterErrorCode.INVALID_PAYLOAD,
    });
  });

  it('should throw INVALID_PAYLOAD when barcode value is empty', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    await expect(
      useCase.execute(buildValidLabel({ barcode: { value: '' } })),
    ).rejects.toMatchObject({
      code: PrinterErrorCode.INVALID_PAYLOAD,
    });
  });

  it('should throw INVALID_PAYLOAD when width is below minimum (10mm)', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    await expect(useCase.execute(buildValidLabel({ width: 5 }))).rejects.toMatchObject({
      code: PrinterErrorCode.INVALID_PAYLOAD,
    });
  });

  it('should throw INVALID_PAYLOAD when copies is a non-integer', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    await expect(useCase.execute(buildValidLabel({ copies: 1.5 }))).rejects.toMatchObject({
      code: PrinterErrorCode.INVALID_PAYLOAD,
    });
  });

  it('should throw NOT_CONNECTED when no device is connected', async () => {
    const adapter = new MockPrinterAdapter({ labelDelayMs: 10 });
    await adapter.initialize();
    const useCase = new PrintLabelUseCase(adapter);

    await expect(useCase.execute(buildValidLabel())).rejects.toMatchObject({
      code: PrinterErrorCode.NOT_CONNECTED,
    });
  });

  it('should emit jobStarted and jobCompleted events', async () => {
    const adapter = await setupConnectedAdapter();
    const useCase = new PrintLabelUseCase(adapter);

    const eventTypes: string[] = [];
    const unsubscribe = adapter.observeEvents(e => eventTypes.push(e.type));

    await useCase.execute(buildValidLabel());
    unsubscribe();

    expect(eventTypes).toContain('jobStarted');
    expect(eventTypes).toContain('jobCompleted');
  });
});
