import type {
  IPrinterService,
  NormalizedLabelPayload,
  PrintJobOptions,
  PrintJobResult,
} from '@domain/index';

/**
 * Use case: Print a normalized label payload on the target printer.
 */
export class PrintLabelUseCase {
  constructor(private readonly service: IPrinterService) {}

  async execute(
    deviceId: string,
    payload: NormalizedLabelPayload,
    options?: PrintJobOptions
  ): Promise<PrintJobResult> {
    return this.service.printLabel(deviceId, payload, options);
  }
}
