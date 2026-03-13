import { PrintJob } from '../../../src/domain/models/PrintJob';
import { PrinterStatus } from '../../../src/domain/models/PrinterStatus';
import { ReceiptPayload } from '../../../src/domain/models/ReceiptPayload';

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildMinimalReceiptPayload(): ReceiptPayload {
  return {
    header: {
      storeName: 'Test Store',
      dateTime: '2024-01-01 10:00',
    },
    sections: [],
    footer: {},
  };
}

function buildReceiptJob(overrides: Partial<PrintJob> = {}): PrintJob {
  return {
    id: 'job-001',
    type: 'receipt',
    payload: buildMinimalReceiptPayload(),
    status: PrinterStatus.Idle,
    createdAt: Date.now(),
    ...overrides,
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('PrintJob model', () => {
  it('should have all required fields when constructed', () => {
    const job = buildReceiptJob();

    expect(job.id).toBe('job-001');
    expect(job.type).toBe('receipt');
    expect(job.status).toBe(PrinterStatus.Idle);
    expect(typeof job.createdAt).toBe('number');
    expect(job.payload).toBeDefined();
  });

  it('should correctly hold a receipt payload', () => {
    const payload = buildMinimalReceiptPayload();
    const job = buildReceiptJob({ payload });

    const storedPayload = job.payload as ReceiptPayload;
    expect(storedPayload.header.storeName).toBe('Test Store');
    expect(storedPayload.sections).toHaveLength(0);
  });

  it('should support label type jobs', () => {
    const job: PrintJob = {
      id: 'job-002',
      type: 'label',
      payload: {
        title: 'Test Label',
        barcode: { value: '1234567890' },
        width: 50,
        height: 30,
      },
      status: PrinterStatus.Idle,
      createdAt: Date.now(),
    };

    expect(job.type).toBe('label');
    expect(job.id).toBe('job-002');
  });

  it('should allow optional timestamps to be set independently', () => {
    const now = Date.now();
    const job = buildReceiptJob({
      createdAt: now,
      startedAt: now + 100,
      completedAt: now + 600,
      status: PrinterStatus.Idle,
    });

    expect(job.startedAt).toBeDefined();
    expect(job.completedAt).toBeDefined();
    expect(job.completedAt! - job.startedAt!).toBe(500);
  });

  it('should default copies to undefined (caller defaults to 1)', () => {
    const job = buildReceiptJob();
    expect(job.copies).toBeUndefined();
  });

  it('should reflect PrinterStatus.Printing when printing', () => {
    const job = buildReceiptJob({ status: PrinterStatus.Printing });
    expect(job.status).toBe(PrinterStatus.Printing);
  });

  it('should reflect PrinterStatus.Error on failure', () => {
    const job = buildReceiptJob({ status: PrinterStatus.Error });
    expect(job.status).toBe(PrinterStatus.Error);
  });
});
