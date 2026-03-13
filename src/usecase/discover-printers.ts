import type { IPrinterService, PrinterDevice } from '@domain/index';

/**
 * Use case: Discover all available printers.
 */
export class DiscoverPrintersUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(): Promise<PrinterDevice[]> {
    return this.service.discoverPrinters();
  }
}
