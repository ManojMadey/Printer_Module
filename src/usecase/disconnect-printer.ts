import type { IPrinterService } from '@domain/index';

/**
 * Use case: Disconnect from a printer.
 */
export class DisconnectPrinterUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(deviceId: string): Promise<void> {
    return this.service.disconnectPrinter(deviceId);
  }
}
