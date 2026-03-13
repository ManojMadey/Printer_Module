import type { IPrinterService, PrinterStatus, PrinterCapability } from '@domain/index';

/**
 * Use case: Get current status of a printer.
 */
export class GetPrinterStatusUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(deviceId: string): Promise<PrinterStatus> {
    return this.service.getPrinterStatus(deviceId);
  }
}

/**
 * Use case: Get capabilities of a printer.
 */
export class GetPrinterCapabilitiesUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(deviceId: string): Promise<PrinterCapability> {
    return this.service.getPrinterCapabilities(deviceId);
  }
}
