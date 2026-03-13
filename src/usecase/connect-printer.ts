import type { IPrinterService } from '@domain/index';

/**
 * Use case: Connect to a discovered printer by device ID.
 */
export class ConnectPrinterUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(deviceId: string): Promise<void> {
    return this.service.connectPrinter(deviceId);
  }
}
