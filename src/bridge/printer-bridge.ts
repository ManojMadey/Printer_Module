import { NativeModules, Platform } from 'react-native';
import { PrinterService } from '@service/printer-service';
import { AndroidPrinterAdapter } from '@infrastructure/adapter/android';
import { WindowsPrinterAdapter } from '@infrastructure/adapter/windows';

const { NukkadPrinterModule, NukkadPrinterModuleWindows } = NativeModules;

/**
 * Bridge helper to initialize PrinterService with the correct native adapter
 * based on the current platform (Android or Windows).
 */
export class PrinterBridge {
  private static instance: PrinterBridge;
  private service: PrinterService | null = null;

  private constructor() {}

  static getInstance(): PrinterBridge {
    if (!PrinterBridge.instance) {
      PrinterBridge.instance = new PrinterBridge();
    }
    return PrinterBridge.instance;
  }

  /**
   * Initialize the printer service with platform-specific adapter.
   */
  async initialize(): Promise<PrinterService> {
    if (this.service) {
      return this.service;
    }

    this.service = PrinterService.getInstance();

    if (Platform.OS === 'android' && NukkadPrinterModule) {
      const androidAdapter = new AndroidPrinterAdapter();
      // Inject the adapter into the service
      (this.service as any).adapter = androidAdapter;
    } else if (Platform.OS === 'windows' && NukkadPrinterModuleWindows) {
      const windowsAdapter = new WindowsPrinterAdapter();
      (this.service as any).adapter = windowsAdapter;
    } else {
      throw new Error(`Printer module not available for platform: ${Platform.OS}`);
    }

    await this.service.initialize({ autoDiscovery: false, debug: false });
    return this.service;
  }

  /**
   * Get the initialized printer service.
   */
  getService(): PrinterService {
    if (!this.service) {
      throw new Error('PrinterService not initialized. Call initialize() first.');
    }
    return this.service;
  }

  /**
   * Dispose and clean up resources.
   */
  async dispose(): Promise<void> {
    if (this.service) {
      await this.service.dispose();
      this.service = null;
    }
  }

  /**
   * Check if platform is supported.
   */
  static isSupported(): boolean {
    return (
      (Platform.OS === 'android' && NukkadPrinterModule !== undefined) ||
      (Platform.OS === 'windows' && NukkadPrinterModuleWindows !== undefined)
    );
  }
}
