# API Contract Reference

> **Status: Placeholder**
>
> This document will be filled by **Person A (Prompt 3 output)**.
>
> It will document the full public API surface of `PrinterModule`, including:
> - Method signatures with parameter types and return types
> - Error codes and when each is thrown
> - Event types and their payload shapes
> - Version compatibility notes

## Sections (to be completed)

- `PrinterModule` constructor
- `initialize()`
- `discoverPrinters(options?)`
- `connect(deviceId)`
- `disconnect()`
- `getStatus()`
- `printReceipt(payload)`
- `printLabel(payload)`
- `cancelJob(jobId)`
- `on(callback)` / event subscription
- `ReceiptPayload` schema
- `LabelPayload` schema
- `PrinterEvent` union type reference
- Error code catalogue (`PrinterErrorCode`)
