import type {
  IPrinterService,
  NormalizedReceiptPayload,
  PrintJobOptions,
  PrintJobResult,
} from '@domain/index';

/**
 * Use case: Print a normalized receipt payload on the target printer.
 */
export class PrintReceiptUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(
    deviceId: string,
    payload: NormalizedReceiptPayload,
    options?: PrintJobOptions
  ): Promise<PrintJobResult> {
    return this.service.printReceipt(deviceId, payload, options);
  }
}
