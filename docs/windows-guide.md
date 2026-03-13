# Windows Implementation Guide

> **Status: Placeholder**
>
> This document will be completed by the Windows developer responsible for
> implementing the native USB transport and print spooler integration.

## Sections (to be completed)

### Prerequisites
- React Native Windows setup (`react-native-windows`)
- WinUI 3 / UWP target selection
- Visual Studio 2022 with C++ and C# workloads
- `usbview.exe` for USB device enumeration debugging

### Implementing UsbWindowsTransport.cs
- Using `Windows.Devices.Enumeration.DeviceInformation.FindAllAsync()` with AQS filter
- Opening `Windows.Devices.Usb.UsbDevice` via `FromIdAsync()`
- Bulk pipe data transfer: `UsbBulkOutPipe.OutputStream` + `DataWriter`
- Handling `DeviceWatcher` for hot-plug / unplug events
- Required capabilities in `Package.appxmanifest` (`usb` / `humaninterfacedevice`)

### RAW Print Spooler Path (alternative)
- Installing printer via `Windows.Devices.Printers`
- Sending RAW data via `System.Drawing.Printing.PrintDocument` with `RawPrinterHelper`
- This path works for printers already installed via the Windows printer wizard

### Implementing PrinterModule.cs methods
- `EnumeratePrinters()` — DeviceInformation AQS query for USB printers
- `OpenPrinter()` — UsbWindowsTransport.OpenAsync()
- `SendRawData()` — base64 decode, background Task, event emission via `[ReactEvent]`
- `SendZpl()` — UTF-8 encode, background Task, event emission

### Registering the Native Module
- Implementing `IReactPackageProvider` and adding to `ReactNativeHost`
- Codegen-free approach with `[ReactModule]` attributes (Microsoft.ReactNative.Managed)

### Debugging
- Using Device Manager to verify USB device detection
- ETW tracing for Windows.Devices.Usb
- Common `AccessStatus.Denied` causes and manifest fixes

### Supported Printer Models (to be verified)
- Epson TM-T82X (80mm, USB — RAW spooler path)
- Zebra ZD220 (label, USB — ZPL path)
- Generic ESC/POS thermal printers via "Generic / Text Only" driver
