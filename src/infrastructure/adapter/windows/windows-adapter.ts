import { NativeModules, Platform } from 'react-native';
import {
  IPrinterAdapter,
  PrinterDevice,
  PrinterCapability,
  PrinterStatus,
  NormalizedReceiptPayload,
  NormalizedLabelPayload,
  PrintJobResult,
  PrintError,
  PrintErrorCode,
  TransportType,
  createDefaultReceiptCapability,
  createDefaultLabelCapability,
  createDefaultStatus,
  createOfflineStatus,
  PrintJobResultBuilder,
} from '@domain/index';

const { NukkadPrinterModuleWindows } = NativeModules;

/**
 * Windows implementation of IPrinterAdapter.
 * Bridges TypeScript to the native C# NukkadPrinterModuleWindows via React Native NativeModules.
 * Handles USB/Serial transport for thermal receipt and label printers on Windows POS.
 */
export class WindowsPrinterAdapter implements IPrinterAdapter {
  private listeners: Map<string, Array<(event: any) => void>> = new Map();
  private deviceEventSubscription: any = null;

  constructor() {
    if (Platform.OS === 'windows' && NukkadPrinterModuleWindows) {
      this.setupEventBridge();
    }
  }

  private setupEventBridge(): void {
    // Windows uses a polling-based event model via NativeModules callback
    if (!NukkadPrinterModuleWindows.addListener) return;
    this.deviceEventSubscription = NukkadPrinterModuleWindows.addListener(
      'PrinterEvent',
      (event: any) => {
        const mapped = `${event.category}:${event.action}`;
        this.emit(mapped, event.data);
      }
    );
  }

  private emit(event: string, data: any): void {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach((cb) => cb(data));
  }

  // ==================== DISCOVERY ====================

  async discoverPrinters(): Promise<PrinterDevice[]> {
    this.assertWindows();
    try {
      const raw: any[] = await NukkadPrinterModuleWindows.discoverPrinters();
      return raw.map((d) => this.mapNativeDevice(d));
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.DEVICE_NOT_FOUND);
    }
  }

  async startDiscovery(): Promise<void> {
    this.assertWindows();
    try {
      await NukkadPrinterModuleWindows.startDiscovery();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.INTERNAL_ERROR);
    }
  }

  async stopDiscovery(): Promise<void> {
    this.assertWindows();
    try {
      await NukkadPrinterModuleWindows.stopDiscovery();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.INTERNAL_ERROR);
    }
  }

  // ==================== CONNECTION ====================

  async connect(device: PrinterDevice): Promise<void> {
    this.assertWindows();
    try {
      await NukkadPrinterModuleWindows.connect(
        device.id,
        device.transport,
        device.metadata?.portName ?? ''
      );
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.TRANSPORT_ERROR);
    }
  }

  async disconnect(deviceId: string): Promise<void> {
    this.assertWindows();
    try {
      await NukkadPrinterModuleWindows.disconnect(deviceId);
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.TRANSPORT_ERROR);
    }
  }

  // ==================== STATUS & CAPABILITIES ====================

  async getStatus(deviceId: string): Promise<PrinterStatus> {
    this.assertWindows();
    try {
      const raw = await NukkadPrinterModuleWindows.getStatus(deviceId);
      return this.mapNativeStatus(raw);
    } catch (err) {
      return createOfflineStatus('Failed to query printer status');
    }
  }

  async getCapabilities(deviceId: string): Promise<PrinterCapability> {
    this.assertWindows();
    try {
      const raw = await NukkadPrinterModuleWindows.getCapabilities(deviceId);
      return this.mapNativeCapabilities(raw);
    } catch (err) {
      return createDefaultReceiptCapability();
    }
  }

  // ==================== PRINTING ====================

  async printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload
  ): Promise<PrintJobResult> {
    this.assertWindows();
    const startTime = Date.now();
    try {
      const serialized = JSON.stringify(payload, (_, value) => {
        if (value instanceof Buffer) return Array.from(value);
        if (value instanceof Map) return Object.fromEntries(value);
        return value;
      });
      const raw = await NukkadPrinterModuleWindows.printReceipt(deviceId, serialized);
      return new PrintJobResultBuilder()
        .setJobId(raw.jobId ?? `win-job-${Date.now()}`)
        .setDeviceId(deviceId)
        .setSuccess(true)
        .setCopiesPrinted(raw.copiesPrinted ?? 1)
        .setDurationMs(Date.now() - startTime)
        .build();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.PRINTER_ERROR);
    }
  }

  async printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload
  ): Promise<PrintJobResult> {
    this.assertWindows();
    const startTime = Date.now();
    try {
      const serialized = JSON.stringify(payload, (_, value) => {
        if (value instanceof Map) return Object.fromEntries(value);
        if (value instanceof Date) return value.toISOString();
        return value;
      });
      const raw = await NukkadPrinterModuleWindows.printLabel(deviceId, serialized);
      return new PrintJobResultBuilder()
        .setJobId(raw.jobId ?? `win-job-${Date.now()}`)
        .setDeviceId(deviceId)
        .setSuccess(true)
        .setCopiesPrinted(raw.copiesPrinted ?? 1)
        .setDurationMs(Date.now() - startTime)
        .build();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.PRINTER_ERROR);
    }
  }

  // ==================== EVENTS ====================

  on(event: string, callback: (event: any) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: (event: any) => void): void {
    const callbacks = this.listeners.get(event) || [];
    this.listeners.set(event, callbacks.filter((cb) => cb !== callback));
  }

  dispose(): void {
    if (this.deviceEventSubscription) {
      this.deviceEventSubscription.remove?.();
      this.deviceEventSubscription = null;
    }
    this.listeners.clear();
  }

  // ==================== PRIVATE HELPERS ====================

  private assertWindows(): void {
    if (Platform.OS !== 'windows') {
      throw new PrintError(
        'WindowsPrinterAdapter can only run on Windows',
        PrintErrorCode.NOT_IMPLEMENTED,
        { isRetryable: false }
      );
    }
    if (!NukkadPrinterModuleWindows) {
      throw new PrintError(
        'NukkadPrinterModuleWindows native module not linked',
        PrintErrorCode.INTERNAL_ERROR,
        { isRetryable: false }
      );
    }
  }

  private mapNativeDevice(raw: any): PrinterDevice {
    const transport: TransportType =
      raw.transport === 'usb' ? TransportType.USB :
      raw.transport === 'bluetooth' ? TransportType.BLUETOOTH :
      TransportType.WIFI;
    return {
      id: raw.id ?? `win-device-${raw.portName}`,
      name: raw.name ?? raw.portName ?? 'Windows Printer',
      vendorId: raw.vendorId ?? 0,
      productId: raw.productId,
      transport,
      capabilities: raw.isLabel
        ? createDefaultLabelCapability()
        : createDefaultReceiptCapability(),
      status: createDefaultStatus(),
      isConnected: raw.isConnected ?? false,
      model: raw.model,
      manufacturer: raw.manufacturer,
      metadata: { portName: raw.portName, driverName: raw.driverName },
    };
  }

  private mapNativeStatus(raw: any): PrinterStatus {
    return {
      online: raw.online ?? false,
      paperAvailable: raw.paperAvailable ?? false,
      coverOpen: raw.coverOpen ?? false,
      lastStatusAt: new Date(),
      message: raw.message ?? '',
      queueDepth: raw.queueDepth ?? 0,
    };
  }

  private mapNativeCapabilities(raw: any): PrinterCapability {
    const base = raw.supportsLabel
      ? createDefaultLabelCapability()
      : createDefaultReceiptCapability();
    return {
      ...base,
      paperWidthMm: raw.paperWidthMm ?? base.paperWidthMm,
      maxLineWidth: raw.maxLineWidth ?? base.maxLineWidth,
      dpi: raw.dpi ?? base.dpi,
    };
  }

  private mapNativeError(err: any, fallbackCode: PrintErrorCode): PrintError {
    if (err instanceof PrintError) return err;
    const msg: string = err?.message ?? String(err);
    let code = fallbackCode;
    if (msg.includes('NOT_FOUND') || msg.includes('not found')) code = PrintErrorCode.DEVICE_NOT_FOUND;
    else if (msg.includes('TIMEOUT') || msg.includes('timeout')) code = PrintErrorCode.COMMUNICATION_TIMEOUT;
    else if (msg.includes('PAPER') || msg.includes('paper')) code = PrintErrorCode.OUT_OF_PAPER;
    else if (msg.includes('PERMISSION') || msg.includes('access')) code = PrintErrorCode.PERMISSION_DENIED;
    return new PrintError(msg, code, { cause: err, isRetryable: true });
  }
}
