# Cross-Platform Printer Module - Architecture Design

## 1. Project Overview

A **shared, multi-consumer printer SDK** for Retail POS and Dino POS on Android and Windows. The module encapsulates thermal printer logic (3-inch receipt and label printing) in a platform-agnostic TypeScript core, with native adapters for each platform.

**Key Principle**: The module owns printer logic. Apps own mapping and composition.

---

## 2. Core Architecture Layers

### 2.1 Layer Stack (Bottom to Top)

```
┌─────────────────────────────────────────┐
│  Consuming Apps (Retail, Dino)          │
│  - Business models, mappers, UI         │
├─────────────────────────────────────────┤
│  App Mapper Layer                       │
│  - RetailReceiptMapper                  │
│  - DinoPrinterMapper                    │
│  - Normalized payload transformation    │
├─────────────────────────────────────────┤
│  Shared Printer Module (TypeScript)     │
│  - Domain contracts (receipt/label)     │
│  - Renderer abstraction (ESC/POS logic) │
│  - Print job orchestration              │
│  - Device discovery service             │
├─────────────────────────────────────────┤
│  Native Adapter Layer (Android/Windows) │
│  - AndroidPrinterAdapter                │
│  - WindowsPrinterAdapter                │
│  - USB/Bluetooth/WiFi transports        │
├─────────────────────────────────────────┤
│  React Native Bridge                    │
│  - NativeModule wrappers                │
│  - Event emitters                       │
├─────────────────────────────────────────┤
│  Device Hardware (Printer)              │
└─────────────────────────────────────────┘
```

### 2.2 Separation of Concerns

| Layer | Responsibility | Boundary |
|-------|---|---|
| **Printer Module** | Generic printer discovery, receipt/label rendering, print job management | No app-specific knowledge |
| **App Mapper** | Transform Retail/Dino models → normalized payloads | Outside shared module |
| **Native Adapter** | USB/BT/WiFi communication, permission handling, device detection | Platform-specific |
| **React Native Bridge** | TypeScript ↔ Native module communication | Standard RN bridge interface |

---

## 3. Design Patterns Applied

- **Adapter Pattern**: Android/Windows native-to-shared TypeScript bridge
- **Strategy Pattern**: Multiple transport strategies (USB, Bluetooth, WiFi)
- **Factory Pattern**: Printer creation based on capabilities
- **Mapper Pattern**: Retail/Dino models → normalized payloads
- **Dependency Inversion**: Adapters depend on shared contracts, not vice versa
- **Repository Pattern**: Device discovery & caching

---

## 4. Folder Structure

```
printer-module/
├── src/
│   ├── domain/                          # Pure TypeScript business logic
│   │   ├── models/
│   │   │   ├── printer.ts               # Printer device model
│   │   │   ├── capability.ts            # Printer capabilities
│   │   │   ├── transport.ts             # Transport type enumeration
│   │   │   ├── status.ts                # Printer status model
│   │   │   ├── receipt.ts               # Normalized receipt payload
│   │   │   ├── label.ts                 # Normalized label payload
│   │   │   ├── job.ts                   # Print job contract
│   │   │   ├── result.ts                # Print result model
│   │   │   └── error.ts                 # Error types
│   │   ├── contracts/
│   │   │   ├── adapter.ts               # Adapter interface
│   │   │   ├── renderer.ts              # Renderer abstraction
│   │   │   └── service.ts               # Service contracts
│   │   └── events/
│   │       ├── device-event.ts          # Device events
│   │       └── job-event.ts             # Job events
│   │
│   ├── usecase/                         # Business logic
│   │   ├── discover-printers.ts
│   │   ├── connect-printer.ts
│   │   ├── print-receipt.ts
│   │   ├── print-label.ts
│   │   ├── get-status.ts
│   │   └── cancel-job.ts
│   │
│   ├── infrastructure/
│   │   ├── adapter/
│   │   │   ├── android/
│   │   │   │   ├── android-printer-adapter.ts
│   │   │   │   ├── usb-transport.ts
│   │   │   │   ├── bluetooth-transport.ts
│   │   │   │   ├── wifi-transport.ts
│   │   │   │   └── discovery-service.ts
│   │   │   ├── windows/
│   │   │   │   ├── windows-printer-adapter.ts
│   │   │   │   ├── usb-transport-windows.ts
│   │   │   │   └── discovery-service-windows.ts
│   │   │   └── mock/
│   │   │       └── mock-adapter.ts
│   │   │
│   │   └── renderer/
│   │       ├── escpos-renderer.ts       # ESC/POS command generation
│   │       ├── label-renderer.ts        # Label/barcode rendering
│   │       └── formatting-utils.ts      # Shared formatting logic
│   │
│   ├── bridge/
│   │   ├── printer-module-bridge.ts     # React Native bridge layer
│   │   └── event-emitter.ts
│   │
│   ├── mapper/                          # App-specific mappers
│   │   ├── retail/
│   │   │   ├── receipt-mapper.ts
│   │   │   └── label-mapper.ts
│   │   └── dino/
│   │       ├── receipt-mapper.ts
│   │       └── label-mapper.ts
│   │
│   └── service/                         # Orchestration
│       ├── printer-service.ts           # Main facade
│       └── print-orchestrator.ts
│
├── native/
│   ├── android/
│   │   ├── java/
│   │   │   └── com/nukkadshops/printer/
│   │   │       ├── PrinterModule.java   # RN module entry point
│   │   │       ├── AndroidPrinterAdapter.java
│   │   │       ├── UsbTransport.java
│   │   │       ├── BluetoothTransport.java
│   │   │       ├── WifiTransport.java
│   │   │       └── discovery/
│   │   │           └── PrinterDiscovery.java
│   │   └── AndroidManifest.xml
│   │
│   └── windows/
│       ├── cs/
│       │   └── NukkadShops.Printer/
│       │       ├── PrinterModule.cs     # RN module entry point
│       │       ├── WindowsPrinterAdapter.cs
│       │       ├── UsbTransport.cs
│       │       └── discovery/
│       │           └── PrinterDiscovery.cs
│       └── PrinterModule.csproj
│
├── test/
│   ├── unit/
│   │   ├── domain/
│   │   ├── usecase/
│   │   ├── mapper/
│   │   └── renderer/
│   ├── integration/
│   │   ├── adapter-contract-tests.ts
│   │   ├── receipt-rendering.ts
│   │   └── label-rendering.ts
│   └── mock/
│       └── mock-adapter.ts
│
├── examples/
│   ├── retail-integration/
│   │   ├── retail-mapper.ts
│   │   └── usage-example.ts
│   └── dino-integration/
│       ├── dino-mapper.ts
│       └── usage-example.ts
│
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

---

## 5. Shared vs App-Specific Boundaries

### 5.1 Shared Module Owns (Printer Module)

✅ **DO INCLUDE:**
- Generic printer discovery (USB, Bluetooth, WiFi)
- Generic device connection/disconnection
- Generic status querying
- ESC/POS command generation (standard codes)
- 3-inch receipt rendering (text, lines, alignment, fonts)
- Label/barcode rendering (TSC/DSP commands)
- Print job queueing and execution
- Error handling and recovery
- Event emission (device found, print started, print completed, etc.)
- Capability reporting
- Mock adapter for testing

❌ **DO NOT INCLUDE:**
- Retail business models (Bill, Product, Billing, etc.)
- Dino business models (TableData, MenuCartItem, KOT, etc.)
- App-specific formatting (invoice layout, KOT layout)
- App-specific payment methods, tax models, discounts
- App-specific event logging (RLCC, settlement tracking)
- UI layer
- Persistence/database logic

### 5.2 Apps Own (Outside Printer Module)

✅ **Apps must provide:**
- Data mappers (Retail model → Receipt payload; Dino model → Receipt payload)
- Layout customization (logo, footer messages, company-specific formatting)
- Business logic orchestration (which receipts to print, when, how many copies)
- Integration with their business models
- Persistence of print history (if needed)
- UI controllers and screens

---

## 6. Data Flow (Example: Print Receipt)

### Retail Receipt Flow

```
Retail Billing Model
  ↓
RetailReceiptMapper.mapBillingToReceipt(billing)
  → NormalizedReceiptPayload
  ↓
PrinterService.printReceipt(payload, deviceId, options)
  ↓
PrintOrchestrator.executeJob()
  ↓
EscPosRenderer.renderReceipt(payload)
  → ESC/POS byte array
  ↓
AndroidPrinterAdapter.sendBytes(bytes, deviceId, transport)
  ↓
USBTransport.send(bytes) / BluetoothTransport.send(bytes) / WiFiTransport.send(bytes)
  ↓
Physical Printer Output
```

### Dino KOT/Receipt Flow

```
Dino TableData (KOT) Model
  ↓
DinoPrinterMapper.mapTableDataToReceipt(tableData)
  → NormalizedReceiptPayload
  ↓
PrinterService.printReceipt(payload, deviceId, options)
  ↓
[Same as Retail from here on]
```

---

## 7. Contract Definitions (TypeScript Interfaces)

### 7.1 Printer Device Model

```typescript
interface PrinterDevice {
  id: string;                    // Unique device ID
  name: string;                  // Display name
  vendorId: number;              // USB vendor ID
  productId: number;             // USB product ID (if applicable)
  transport: TransportType;      // USB, Bluetooth, WiFi
  capabilities: PrinterCapability;
  status: PrinterStatus;
  isConnected: boolean;
  lastConnectedAt?: Date;
}

enum TransportType {
  USB = 'usb',
  BLUETOOTH = 'bluetooth',
  WIFI = 'wifi'
}
```

### 7.2 Printer Capability Model

```typescript
interface PrinterCapability {
  supportsReceipt: boolean;
  supportsLabel: boolean;
  paperWidthMm: number;          // 80mm for 3-inch
  maxLineWidth: number;          // Characters (48 for 3-inch at 200 DPI)
  supportsPaperCut: boolean;
  supportsCashDrawer: boolean;
  supportsImage: boolean;
  supportsBarcode: boolean;
  supportsQrCode: boolean;
  maxImageWidth?: number;
  dpi: number;                    // 180 or 200
  features: PrinterFeature[];
}

enum PrinterFeature {
  CASH_DRAWER = 'cash_drawer',
  PAPER_CUT = 'paper_cut',
  IMAGE_PRINTING = 'image_printing',
  BARCODE_PRINTING = 'barcode_printing',
  QR_CODE_PRINTING = 'qr_code'
}
```

### 7.3 Normalized Receipt Payload

```typescript
interface NormalizedReceiptPayload {
  // Header section
  header: ReceiptSection;

  // Line items section
  items: ReceiptItemSection[];

  // Tax/totals section
  totals: ReceiptTotalsSection;

  // Footer section
  footer?: ReceiptSection;

  // Print options
  options?: ReceiptPrintOptions;

  // App-specific extension (for future KOT/Dino-specific sections)
  extensions?: Map<string, unknown>;
}

interface ReceiptSection {
  type: 'text' | 'line' | 'barcode' | 'qr' | 'image';
  alignment?: 'left' | 'center' | 'right';
  content: string | Buffer;
  fontSize?: 'small' | 'normal' | 'large';
  bold?: boolean;
  width?: number;
}

interface ReceiptItemSection {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  alignment?: 'left' | 'center' | 'right';
}

interface ReceiptTotalsSection {
  subtotal: number;
  discounts?: Array<{ name: string; amount: number }>;
  taxes?: Array<{ name: string; percent: number; amount: number }>;
  total: number;
}

interface ReceiptPrintOptions {
  copies: number;
  openCashDrawer?: boolean;
  cutPaper?: boolean;
  skipFinal?: boolean;          // For pre-bill (Dino KOT)
}
```

### 7.4 Label Payload

```typescript
interface NormalizedLabelPayload {
  barcode: string;
  barcodeType?: 'code128' | 'ean13' | 'qr';
  mrp?: number;
  productName?: string;
  additionalInfo?: Map<string, string>;
  options?: LabelPrintOptions;
}

interface LabelPrintOptions {
  copies?: number;
  printSample?: boolean;
}
```

### 7.5 Native Adapter Contract

```typescript
interface IPrinterAdapter {
  // Discovery
  discoverPrinters(): Promise<PrinterDevice[]>;

  // Connection
  connect(device: PrinterDevice): Promise<void>;
  disconnect(deviceId: string): Promise<void>;

  // Status & Capabilities
  getStatus(deviceId: string): Promise<PrinterStatus>;
  getCapabilities(deviceId: string): Promise<PrinterCapability>;

  // Printing
  printReceipt(
    deviceId: string,
    payload: NormalizedReceiptPayload
  ): Promise<PrintJobResult>;

  printLabel(
    deviceId: string,
    payload: NormalizedLabelPayload
  ): Promise<PrintJobResult>;

  // Job Management
  cancelJob(jobId: string): Promise<void>;

  // Events
  on(event: string, callback: (...args: any[]) => void): void;
  off(event: string, callback: (...args: any[]) => void): void;
}
```

---

## 8. Transport Strategy

### Android
- **Primary**: USB (via UsbManager, UsbDevice, UsbDeviceConnection)
- **Secondary**: Bluetooth (socket communication)
- **Tertiary**: WiFi (socket communication)
- **Fallback**: Progressive degradation based on device availability

### Windows
- **Primary**: USB (via WinUSB or similar)
- **Secondary**: Bluetooth (via Windows Bluetooth APIs)
- **Tertiary**: Network/WiFi (socket communication)

---

## 9. Renderer Architecture

### ESC/POS Renderer (Shared Logic)

```typescript
class EscPosRenderer implements IRenderer {
  render(payload: NormalizedReceiptPayload): Buffer {
    const commands: number[] = [];

    // 1. Reset printer
    commands.push(...this.ESC_RESET);

    // 2. Render header
    commands.push(...this.renderSection(payload.header));

    // 3. Render items
    for (const item of payload.items) {
      commands.push(...this.renderItem(item));
    }

    // 4. Render totals
    commands.push(...this.renderTotals(payload.totals));

    // 5. Render footer
    if (payload.footer) {
      commands.push(...this.renderSection(payload.footer));
    }

    // 6. Paper cut (if requested)
    if (payload.options?.cutPaper) {
      commands.push(...this.PAPER_CUT);
    }

    // 7. Cash drawer (if requested)
    if (payload.options?.openCashDrawer) {
      commands.push(...this.CASH_DRAWER_OPEN);
    }

    return Buffer.from(commands);
  }

  private renderSection(section: ReceiptSection): number[] { /*...*/ }
  private renderItem(item: ReceiptItemSection): number[] { /*...*/ }
  private renderTotals(totals: ReceiptTotalsSection): number[] { /*...*/ }
}
```

### Label Renderer

- Generate TSC/DSP commands for barcode printers
- Support multiple barcode formats (Code128, EAN13, QR)
- Handle vendor-specific command variations (Wincode, Godex, HPRT)

---

## 10. Event Model

### Device Events

```typescript
enum DeviceEventType {
  DEVICE_FOUND = 'device_found',
  DEVICE_LOST = 'device_lost',
  DEVICE_CONNECTED = 'device_connected',
  DEVICE_DISCONNECTED = 'device_disconnected',
  DEVICE_STATUS_CHANGED = 'device_status_changed'
}

interface DeviceEvent {
  type: DeviceEventType;
  device: PrinterDevice;
  timestamp: Date;
}
```

### Print Job Events

```typescript
enum JobEventType {
  JOB_STARTED = 'job_started',
  JOB_PROCESSING = 'job_processing',
  JOB_COMPLETED = 'job_completed',
  JOB_FAILED = 'job_failed',
  JOB_CANCELLED = 'job_cancelled'
}

interface JobEvent {
  type: JobEventType;
  jobId: string;
  deviceId: string;
  status: PrintJobStatus;
  timestamp: Date;
  error?: PrintError;
}
```

---

## 11. Error Handling

### Error Hierarchy

```typescript
class PrintError extends Error {
  code: PrintErrorCode;
  context: Map<string, unknown>;
}

enum PrintErrorCode {
  // Device errors
  DEVICE_NOT_FOUND = 'DEVICE_NOT_FOUND',
  DEVICE_DISCONNECTED = 'DEVICE_DISCONNECTED',
  PERMISSION_DENIED = 'PERMISSION_DENIED',

  // Transport errors
  TRANSPORT_ERROR = 'TRANSPORT_ERROR',
  COMMUNICATION_TIMEOUT = 'COMMUNICATION_TIMEOUT',

  // Job errors
  INVALID_PAYLOAD = 'INVALID_PAYLOAD',
  RENDERING_FAILED = 'RENDERING_FAILED',
  JOB_CANCELLED = 'JOB_CANCELLED',

  // Hardware errors
  PRINTER_OFFLINE = 'PRINTER_OFFLINE',
  OUT_OF_PAPER = 'OUT_OF_PAPER',
  COVER_OPEN = 'COVER_OPEN'
}
```

---

## 12. SOLID Principles Application

| Principle | Application |
|-----------|---|
| **S - Single Responsibility** | Each class has one reason to change (e.g., EscPosRenderer only handles ESC/POS rendering) |
| **O - Open/Closed** | New transports can be added without modifying existing adapter (new strategies) |
| **L - Liskov Substitution** | Any IPrinterAdapter implementation (Android, Windows, Mock) can be used interchangeably |
| **I - Interface Segregation** | Separate contracts for discovery, printing, status instead of one monolithic interface |
| **D - Dependency Inversion** | Adapters implement shared contracts; app code depends on contracts, not implementations |

---

## 13. Known Limitations & Future Extensions

### POC Scope (3-inch receipt + label only)
- Only 3-inch thermal printer support (80mm paper width)
- Only receipt and label document types
- No color printing
- No advanced image processing

### Future Extensions (Not in POC)
- **Dino KOT/Token Printing**: Add KOTReceipt payload type, KOT-specific formatters
- **Retail-Specific Documents**: Add Invoice, GRN, PO, PR payload types
- **6-inch Printer Support**: Add 6-inch formatter variants
- **Bluetooth Low Energy**: Support BLE peripherals
- **Cloud Printing**: Gateway for remote printer management
- **Print Analytics**: Track usage, costs, maintenance

---

## 14. Development Phases

1. **Phase 1 (Design)**: Domain models, contracts, architecture (this document)
2. **Phase 2 (Implementation)**: TypeScript core, mappers, renderers
3. **Phase 3 (Android)**: Android native adapter, USB/BT/WiFi transports
4. **Phase 4 (Windows)**: Windows native adapter, USB transports
5. **Phase 5 (Integration)**: MVVM examples, Retail & Dino mappers
6. **Phase 6 (Testing)**: Unit, integration, contract, platform tests
7. **Phase 7 (Documentation)**: API docs, migration guides, architecture guide

---

## 15. Quality Gates

- **Code Coverage**: ≥95% on shared domain/usecase layer
- **Architecture Tests**: Contract compliance for adapters
- **Receipt Rendering Tests**: Bitmap comparison for sample receipts
- **Performance**: Device discovery < 5s, print job submission < 500ms
- **Platform Parity**: Same API on Android and Windows
- **Consumer Compatibility**: Both Retail and Dino mappers work without modification to shared module

