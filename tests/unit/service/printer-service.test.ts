import { PrinterService, MockAdapter, PrintError, PrintErrorCode } from '@domain/index';

describe('PrinterService', () => {
  let service: PrinterService;

  beforeEach(() => {
    service = PrinterService.getInstance();
    service.setMockMode(true);
  });

  it('should initialize with mock adapter', async () => {
    await service.initialize({ autoDiscovery: false });
    expect(service.isMockMode()).toBe(true);
  });

  it('should discover printers in mock mode', async () => {
    await service.initialize();
    const mockAdapter = service.getMockAdapter();
    
    if (mockAdapter) {
      const device = {
        id: 'mock-1',
        name: 'Mock Printer',
        vendorId: 0x0000,
        transport: 'usb',
        capabilities: { supportsReceipt: true, supportsLabel: false, paperWidthMm: 80, maxLineWidth: 48, dpi: 200, features: [], supportedLineWidths: [48] },
        status: { online: true, paperAvailable: true, coverOpen: false, lastStatusAt: new Date(), queueDepth: 0 },
        isConnected: false,
      };
      mockAdapter.simulatePrinterFound(device);
    }

    const printers = await service.discoverPrinters();
    expect(printers.length).toBeGreaterThan(0);
  });

  it('should throw error when connecting to non-existent device', async () => {
    await service.initialize();
    await expect(service.connectPrinter('non-existent')).rejects.toThrow();
  });
});
