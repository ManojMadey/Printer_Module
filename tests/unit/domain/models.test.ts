import {
  PrinterDeviceBuilder,
  createDefaultReceiptCapability,
  createDefaultLabelCapability,
  createDefaultStatus,
  PrintErrorCode,
  PrintError,
} from '@domain/index';

describe('Domain Models', () => {
  describe('PrinterDeviceBuilder', () => {
    it('should build a valid printer device', () => {
      const device = new PrinterDeviceBuilder()
        .setId('usb-0571-001')
        .setName('Epson TM-T88V')
        .setVendorId(0x0571)
        .setProductId(0x0001)
        .setTransport('usb')
        .setCapabilities(createDefaultReceiptCapability())
        .setStatus(createDefaultStatus())
        .setConnected(true)
        .setModel('TM-T88V')
        .setManufacturer('Epson')
        .build();

      expect(device.id).toBe('usb-0571-001');
      expect(device.name).toBe('Epson TM-T88V');
      expect(device.vendorId).toBe(0x0571);
      expect(device.isConnected).toBe(true);
      expect(device.lastConnectedAt).toBeDefined();
    });

    it('should throw error if required fields missing', () => {
      expect(() => {
        new PrinterDeviceBuilder()
          .setName('Printer')
          .build();
      }).toThrow();
    });
  });

  describe('Capabilities', () => {
    it('should create default receipt capability', () => {
      const cap = createDefaultReceiptCapability();
      expect(cap.supportsReceipt).toBe(true);
      expect(cap.supportsLabel).toBe(false);
      expect(cap.paperWidthMm).toBe(80);
      expect(cap.maxLineWidth).toBe(48);
      expect(cap.supportsPaperCut).toBe(true);
    });

    it('should create default label capability', () => {
      const cap = createDefaultLabelCapability();
      expect(cap.supportsReceipt).toBe(false);
      expect(cap.supportsLabel).toBe(true);
      expect(cap.paperWidthMm).toBe(100);
    });
  });

  describe('PrintError', () => {
    it('should create error with code and context', () => {
      const error = new PrintError(
        'Test error',
        PrintErrorCode.DEVICE_NOT_FOUND,
        { isRetryable: true }
      );

      expect(error.message).toBe('Test error');
      expect(error.code).toBe(PrintErrorCode.DEVICE_NOT_FOUND);
      expect(error.isRetryable).toBe(true);
    });
  });
});
