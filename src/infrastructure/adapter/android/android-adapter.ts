import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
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

const { NukkadPrinterModule } = NativeModules;

/**
 * Android implementation of IPrinterAdapter.
 * Bridges TypeScript to the native Java NukkadPrinterModule via React Native NativeModules.
 * Handles USB transport for thermal receipt and label printers.
 */
export class AndroidPrinterAdapter implements IPrinterAdapter {
  private eventEmitter: NativeEventEmitter | null = null;
  private listeners: Map<string, Array<(event: any) => void>> = new Map();
  private nativeListeners: any[] = [];

  constructor() {
    if (Platform.OS === 'android' && NukkadPrinterModule) {
      this.eventEmitter = new NativeEventEmitter(NukkadPrinterModule);
      this.setupNativeEventBridge();
    }
  }

  private setupNativeEventBridge(): void {
    if (!this.eventEmitter) return;

    const nativeEvents = [
      'device:found',
      'device:lost',
      'device:connected',
      'device:disconnected',
      'device:statusChanged',
      'job:started',
      'job:completed',
      'job:failed',
    ];

    for (const event of nativeEvents) {
      const sub = this.eventEmitter.addListener(event, (data) => {
        this.emit(event, data);
      });
      this.nativeListeners.push(sub);
    }
  }

  private emit(event: string, data: any): void {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach((cb) => cb(data));
  }

  // ==================== DISCOVERY ====================

  async discoverPrinters(): Promise<PrinterDevice[]> {
    this.assertAndroid();
    try {
      const raw: any[] = await NukkadPrinterModule.discoverPrinters();
      return raw.map((d) => this.mapNativeDevice(d));
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.DEVICE_NOT_FOUND);
    }
  }

  async startDiscovery(): Promise<void> {
    this.assertAndroid();
    try {
      await NukkadPrinterModule.startDiscovery();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.INTERNAL_ERROR);
    }
  }

  async stopDiscovery(): Promise<void> {
    this.assertAndroid();
    try {
      await NukkadPrinterModule.stopDiscovery();
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.INTERNAL_ERROR);
    }
  }

  // ==================== CONNECTION ====================

  async connect(device: PrinterDevice): Promise<void> {
    this.assertAndroid();
    try {
      await NukkadPrinterModule.connect(device.id, device.vendorId, device.productId ?? 0);
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.TRANSPORT_ERROR);
    }
  }

  async disconnect(deviceId: string): Promise<void> {
    this.assertAndroid();
    try {
      await NukkadPrinterModule.disconnect(deviceId);
    } catch (err) {
      throw this.mapNativeError(err, PrintErrorCode.TRANSPORT_ERROR);
    }
  }

  // ==================== STATUS & CAPABILITIES ====================

  async getStatus(deviceId: string): Promise<PrinterStatus> {
    this.assertAndroid();
    try {
      const raw = await NukkadPrinterModule.getStatus(deviceId);
      return this.mapNativeStatus(raw);
    } catch (err) {
      return createOfflineStatus('Failed to get printer status');
    }
  }

  async getCapabilities(deviceId: string): Promise<PrinterCapability> {
    this.assertAndroid();
    try {
      const raw = await NukkadPrinterModule.getCapabilities(deviceId);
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
    this.assertAndroid();
    const startTime = Date.now();
    try {
      const serialized = this.serializeReceiptPayload(payload);
      const raw = await NukkadPrinterModule.printReceipt(deviceId, serialized);
      return new PrintJobResultBuilder()
        .setJobId(raw.jobId ?? `job-${Date.now()}`)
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
    this.assertAndroid();
    const startTime = Date.now();
    try {
      const serialized = this.serializeLabelPayload(payload);
      const raw = await NukkadPrinterModule.printLabel(deviceId, serialized);
      return new PrintJobResultBuilder()
        .setJobId(raw.jobId ?? `job-${Date.now()}`)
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
    const filtered = callbacks.filter((cb) => cb !== callback);
    this.listeners.set(event, filtered);
  }

  dispose(): void {
    this.nativeListeners.forEach((sub) => sub.remove());
    this.nativeListeners = [];
    this.listeners.clear();
  }

  // ==================== PRIVATE HELPERS ====================

  private assertAndroid(): void {
    if (Platform.OS !== 'android') {
      throw new PrintError(
        'AndroidPrinterAdapter can only run on Android',
        PrintErrorCode.NOT_IMPLEMENTED,
        { isRetryable: false }
      );
    }
    if (!NukkadPrinterModule) {
      throw new PrintError(
        'NukkadPrinterModule native module not linked',
        PrintErrorCode.INTERNAL_ERROR,
        { isRetryable: false }
      );
    }
  }

  private mapNativeDevice(raw: any): PrinterDevice {
    return {
      id: raw.id ?? `device-${raw.vendorId}-${raw.productId}`,
      name: raw.name ?? 'USB Printer',
      vendorId: raw.vendorId ?? 0,
      productId: raw.productId,
      transport: TransportType.USB,
      capabilities: raw.isLabel
        ? createDefaultLabelCapability()
        : createDefaultReceiptCapability(),
      status: createDefaultStatus(),
      isConnected: raw.isConnected ?? false,
      model: raw.model,
      manufacturer: raw.manufacturer,
      metadata: { usbClass: raw.usbClass, subClass: raw.subClass },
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
      temperatureWarning: raw.temperatureWarning ?? false,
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

  private serializeReceiptPayload(payload: NormalizedReceiptPayload): string {
    return JSON.stringify(payload, (_, value) => {
      if (value instanceof Buffer) return Array.from(value);
      if (value instanceof Map) return Object.fromEntries(value);
      return value;
    });
  }

  private serializeLabelPayload(payload: NormalizedLabelPayload): string {
    return JSON.stringify(payload, (_, value) => {
      if (value instanceof Map) return Object.fromEntries(value);
      if (value instanceof Date) return value.toISOString();
      return value;
    });
  }

  private mapNativeError(err: any, fallbackCode: PrintErrorCode): PrintError {
    if (err instanceof PrintError) return err;
    const msg: string = err?.message ?? String(err);
    let code = fallbackCode;
    if (msg.includes('PERMISSION')) code = PrintErrorCode.USB_PERMISSION_DENIED;
    else if (msg.includes('NOT_FOUND')) code = PrintErrorCode.DEVICE_NOT_FOUND;
    else if (msg.includes('TIMEOUT')) code = PrintErrorCode.COMMUNICATION_TIMEOUT;
    else if (msg.includes('PAPER')) code = PrintErrorCode.OUT_OF_PAPER;
    return new PrintError(msg, code, { cause: err, isRetryable: true });
  }
}
