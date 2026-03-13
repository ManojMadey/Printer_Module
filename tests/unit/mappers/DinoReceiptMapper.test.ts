import { DinoReceiptMapper } from '../../../src/mappers/dino/DinoReceiptMapper';
import { DinoTableData } from '../../../src/mappers/dino/DinoModels';
import { PrinterError, PrinterErrorCode } from '../../../src/domain/models/PrinterError';

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildSampleTableData(overrides: Partial<DinoTableData> = {}): DinoTableData {
  return {
    billId: 'BILL-001',
    billNumber: 'KOT-042',
    restaurantName: 'Dino Bistro',
    addressLines: ['45 Park Street', 'Delhi - 110001'],
    phone: '01123456789',
    gstin: '07AABCD1234E1Z5',
    fssai: '11519011000123',
    tableName: 'Table 5',
    covers: 3,
    serverName: 'Rahul',
    dateTime: '2024-06-01 20:30',
    courses: [
      {
        courseLabel: 'Starters',
        items: [
          {
            menuItemId: 'MENU-001',
            name: 'Veg Spring Roll',
            quantity: 2,
            unitPrice: 120,
            lineTotal: 240,
          },
          {
            menuItemId: 'MENU-002',
            name: 'Chicken Tikka',
            quantity: 1,
            unitPrice: 280,
            lineTotal: 280,
            notes: 'Less spicy',
          },
        ],
      },
      {
        courseLabel: 'Main Course',
        items: [
          {
            menuItemId: 'MENU-003',
            name: 'Dal Makhani',
            quantity: 1,
            unitPrice: 220,
            lineTotal: 220,
          },
        ],
      },
    ],
    billing: {
      subtotal: 740,
      serviceCharge: 74,
      serviceChargeRate: 0.10,
      cgst: 37,
      cgstRate: 0.05,
      sgst: 37,
      sgstRate: 0.05,
      totalTax: 74,
      grandTotal: 888,
      paymentMethod: 'Card',
      paymentReference: 'AUTH987654',
      amountPaid: 888,
      change: 0,
    },
    footerMessage: 'Thank you for dining with us!',
    feedbackUrl: 'https://dino.menu/feedback',
    ...overrides,
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('DinoReceiptMapper', () => {
  const mapper = new DinoReceiptMapper();

  it('should map restaurantName to header.storeName', () => {
    const payload = mapper.map(buildSampleTableData());
    expect(payload.header.storeName).toBe('Dino Bistro');
  });

  it('should include table name and covers in sections', () => {
    const payload = mapper.map(buildSampleTableData());
    const tableSection = payload.sections.find(
      s => s.type === 'text' && s.content?.includes('Table 5'),
    );
    expect(tableSection).toBeDefined();
    expect(tableSection!.content).toContain('Covers: 3');
  });

  it('should include server name in sections', () => {
    const payload = mapper.map(buildSampleTableData());
    const serverSection = payload.sections.find(
      s => s.type === 'text' && s.content?.includes('Rahul'),
    );
    expect(serverSection).toBeDefined();
  });

  it('should include course label sections for each course', () => {
    const payload = mapper.map(buildSampleTableData());
    const starterSection = payload.sections.find(
      s => s.type === 'text' && s.content === 'STARTERS',
    );
    const mainSection = payload.sections.find(
      s => s.type === 'text' && s.content === 'MAIN COURSE',
    );
    expect(starterSection).toBeDefined();
    expect(mainSection).toBeDefined();
  });

  it('should include item rows with notes in table sections', () => {
    const payload = mapper.map(buildSampleTableData());
    const hasChickenTikka = payload.sections.some(
      s =>
        s.type === 'table' &&
        s.rows?.some(r => r[0].includes('Chicken Tikka') && r[0].includes('Less spicy')),
    );
    expect(hasChickenTikka).toBe(true);
  });

  it('should include service charge in billing section', () => {
    const payload = mapper.map(buildSampleTableData());
    const serviceChargeRow = payload.sections.find(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('Service Charge')),
    );
    expect(serviceChargeRow).toBeDefined();
  });

  it('should include CGST and SGST rows in billing section', () => {
    const payload = mapper.map(buildSampleTableData());
    const hasCGST = payload.sections.some(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('CGST')),
    );
    const hasSGST = payload.sections.some(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('SGST')),
    );
    expect(hasCGST).toBe(true);
    expect(hasSGST).toBe(true);
  });

  it('should include FSSAI number in sections', () => {
    const payload = mapper.map(buildSampleTableData());
    const fssaiSection = payload.sections.find(
      s => s.type === 'text' && s.content?.includes('FSSAI'),
    );
    expect(fssaiSection).toBeDefined();
  });

  it('should include feedback QR when feedbackUrl is set', () => {
    const payload = mapper.map(buildSampleTableData());
    expect(payload.qr).toBeDefined();
    expect(payload.qr!.value).toBe('https://dino.menu/feedback');
  });

  it('should skip voided items from courses', () => {
    const data = buildSampleTableData();
    data.courses[0].items[0].voided = true;
    const payload = mapper.map(data);

    const hasVoidedItem = payload.sections.some(
      s => s.type === 'table' && s.rows?.some(r => r[0].includes('Veg Spring Roll')),
    );
    expect(hasVoidedItem).toBe(false);
  });

  it('should throw INVALID_PAYLOAD when restaurantName is empty', () => {
    expect(() => mapper.map(buildSampleTableData({ restaurantName: '' }))).toThrow(
      expect.objectContaining({ code: PrinterErrorCode.INVALID_PAYLOAD }),
    );
  });

  it('should throw INVALID_PAYLOAD when tableName is missing', () => {
    expect(() => mapper.map(buildSampleTableData({ tableName: '' }))).toThrow(
      expect.objectContaining({ code: PrinterErrorCode.INVALID_PAYLOAD }),
    );
  });
});
