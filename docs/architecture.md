# Nukkad Shops Printer SDK — Architecture

## Overview

The printer SDK is a shared React Native library that provides a unified printing
API across two POS products (Retail and Dino) on two platforms (Android and Windows).

The architecture applies **Clean Architecture** principles with an **MVVM** pattern
at the demo/integration layer, and strictly follows **SOLID** design principles.

---

## Layer Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│  Application Layer  (Retail POS App / Dino POS App)             │
│  ViewModel (usePrinterViewModel hook)  ◄── MVVM View layer      │
└───────────────────────────┬─────────────────────────────────────┘
                            │ calls
┌───────────────────────────▼─────────────────────────────────────┐
│  Mapper Layer  (src/mappers/)                                    │
│  RetailReceiptMapper │ RetailLabelMapper                         │
│  DinoReceiptMapper   │ DinoLabelMapper                           │
│  (App-domain model → Printer-domain model)                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │ produces ReceiptPayload / LabelPayload
┌───────────────────────────▼─────────────────────────────────────┐
│  Use Case Layer  (src/usecases/)                                 │
│  DiscoverPrintersUseCase │ ConnectPrinterUseCase                 │
│  PrintReceiptUseCase     │ PrintLabelUseCase                     │
│  GetPrinterStatusUseCase                                         │
└───────────────────────────┬─────────────────────────────────────┘
                            │ calls via IPrinterAdapter
┌───────────────────────────▼─────────────────────────────────────┐
│  Domain Layer  (src/domain/)                                     │
│  Models: PrinterDevice, ReceiptPayload, LabelPayload, PrintJob   │
│  Contracts: IPrinterAdapter, IReceiptRenderer, ILabelRenderer    │
│             ITransport, IMapper                                  │
└───────────────────────────┬─────────────────────────────────────┘
                            │ implemented by
┌───────────────────────────▼─────────────────────────────────────┐
│  Adapter Layer  (src/adapters/)                                  │
│  MockPrinterAdapter   (in-memory, tests/demo)                    │
│  AndroidPrinterAdapter (React Native Android bridge)             │
│  WindowsPrinterAdapter (React Native Windows bridge)             │
└───────────────────────────┬─────────────────────────────────────┘
                            │ uses
┌───────────────────────────▼─────────────────────────────────────┐
│  Renderer Layer  (src/renderers/)                                │
│  AndroidReceiptRenderer │ WindowsReceiptRenderer (ESC/POS)       │
│  AndroidLabelRenderer   │ WindowsLabelRenderer   (ZPL)           │
└───────────────────────────┬─────────────────────────────────────┘
                            │ native bridge call
┌───────────────────────────▼─────────────────────────────────────┐
│  Native Layer  (android/ + windows/)                             │
│  Android: PrinterModule.java + UsbTransport.java                 │
│  Windows: PrinterModule.cs  + UsbWindowsTransport.cs             │
└─────────────────────────────────────────────────────────────────┘
```

---

## Clean Architecture Rules

### Dependency Rule
Dependencies point **inward only**. The domain layer has zero imports from any
other layer. Use-cases import domain contracts. Adapters import domain models.
Mappers import domain models and app-domain stubs.

### Folder Mapping
| Folder | Clean Architecture Layer |
|---|---|
| `src/domain/models/` | Entities |
| `src/domain/contracts/` | Enterprise Business Rules (interfaces) |
| `src/usecases/` | Application Business Rules |
| `src/adapters/` | Interface Adapters |
| `src/renderers/` | Interface Adapters (rendering pipeline) |
| `src/mappers/` | Interface Adapters (data mapping) |
| `example/` | Frameworks & Drivers (React Native UI) |
| `android/` + `windows/` | Frameworks & Drivers (native modules) |

---

## SOLID Principles Applied

### Single Responsibility
Each use-case class does exactly one thing. `PrintReceiptUseCase` validates and
dispatches a receipt — it does not render bytes or manage the transport.

### Open/Closed
Adding a new transport (e.g., Bluetooth TCP bridge) requires a new class
implementing `ITransport`; existing code is unchanged.

Adding a new app integration (e.g., Cafe POS) requires new mapper classes;
use-cases, adapters, and renderers are unchanged.

### Liskov Substitution
`MockPrinterAdapter`, `AndroidPrinterAdapter`, and `WindowsPrinterAdapter` are
interchangeable wherever `IPrinterAdapter` is expected. The contract tests in
`tests/contract/AdapterContract.test.ts` enforce this behaviorally.

### Interface Segregation
The contracts are narrow:
- `ITransport` knows only about bytes
- `IReceiptRenderer` knows only about `ReceiptPayload → Uint8Array`
- `IMapper<S, T>` knows only about mapping one type to another

No class is forced to implement methods it does not need.

### Dependency Inversion
Use-cases receive `IPrinterAdapter` via constructor injection. The `PrinterModule`
facade receives `IPrinterAdapter` via constructor injection. No concrete adapter
type is imported by the domain or use-case layers.

---

## MVVM in the Example App

The example app (`example/`) demonstrates the MVVM pattern:

- **Model**: `PrinterModule` + all `src/` domain types
- **ViewModel**: `usePrinterViewModel` hook — owns all state, exposes typed
  `actions` object, subscribes to `PrinterEvent` stream
- **View**: `PrinterListView`, `PrinterControlView`, `StatusView` — stateless
  functional components that receive state as props and call action callbacks

Views never import `PrinterModule` directly. All printer interactions
go through the ViewModel hook.

---

## Platform Differences

| Concern | Android | Windows |
|---|---|---|
| USB enumeration | `UsbManager.getDeviceList()` | `DeviceInformation.FindAllAsync()` |
| Data transfer | `UsbDeviceConnection.bulkTransfer()` | `UsbBulkOutPipe.OutputStream` |
| Receipt bytes | ESC/POS (AndroidReceiptRenderer) | ESC/POS via RAW spooler |
| Label bytes | ZPL (AndroidLabelRenderer) | ZPL via RAW spooler |
| Native module base | `ReactContextBaseJavaModule` | `[ReactModule]` (Managed) |
| Event emission | `DeviceEventManagerModule` | `[ReactEvent]` attributes |

---

## Key Design Decisions

1. **TypeScript renders, native transfers**: The ESC/POS and ZPL byte generation
   happens in TypeScript (platform-agnostic). The native layer only moves bytes.
   This maximises code sharing and testability.

2. **Mapper pattern over tight coupling**: App-specific models (RetailOrderModel,
   DinoTableData) never cross the printer SDK boundary. Mappers translate them to
   `ReceiptPayload` / `LabelPayload` before entering the SDK.

3. **MockAdapter as first-class citizen**: `MockPrinterAdapter` is production-grade
   code, not a test afterthought. It simulates realistic delays and events,
   enabling UI development and integration testing without hardware.

4. **Contract tests**: `AdapterContract.test.ts` defines the behavioural contract
   any adapter must meet. Running it against a new adapter gives immediate
   confidence that it will work with existing use-cases.

---

## File Count Summary

| Area | Files |
|---|---|
| Domain models | 10 |
| Domain contracts | 5 |
| Use cases | 5 |
| Adapters (TS) | 3 |
| Renderers (TS) | 6 |
| Mappers (TS) | 7 |
| Entry point + index | 2 |
| Android native | 6 |
| Windows native | 6 |
| Example app | 5 |
| Tests | 6 |
| Docs | 6 |
| Config | 6 |
| **Total** | **~73** |
