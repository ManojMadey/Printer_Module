/**
 * Nukkad Shops Printer Module
 * Cross-platform printer SDK for Retail POS and Dino POS
 *
 * Public API - Export all contracts and main service
 */

// Domain models and contracts
export * from '@domain/index';

// PrinterService (main entry point)
export { PrinterService } from '@service/printer-service';

// Infrastructure (adapters, renderers, etc.)
export { MockAdapter } from '@infrastructure/adapter/mock-adapter';
export { AndroidPrinterAdapter } from '@infrastructure/adapter/android';
export { WindowsPrinterAdapter } from '@infrastructure/adapter/windows';
export { EscPosRenderer, LabelRenderer, VendorSpecificLabelRenderer } from '@infrastructure/renderer';

// Use cases
export * from '@usecase/index';

// Mappers (Retail and Dino)
export * from '@mapper/index';

// Bridge
export { PrinterBridge } from '@bridge/printer-bridge';
