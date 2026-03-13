# Android Implementation Guide

> **Status: Placeholder**
>
> This document will be completed by the Android developer responsible for
> implementing the native USB and Bluetooth transport layers.

## Sections (to be completed)

### Prerequisites
- Android SDK setup for RN native modules
- USB permission manifest entries (`<uses-feature android:name="android.hardware.usb.host" />`)
- Required Gradle dependencies

### Implementing UsbTransport.java
- Using `UsbManager.getDeviceList()` to find printers by VID/PID
- Requesting USB permission via `PendingIntent`
- Opening `UsbDeviceConnection` and claiming the interface
- Identifying bulk-in and bulk-out endpoints
- Performing `bulkTransfer()` for send and receive
- Handling `USB_DEVICE_DETACHED` broadcast

### Implementing BluetoothTransport.java (future)
- Using `BluetoothAdapter.getBondedDevices()` for paired printers
- `BluetoothSocket` RFCOMM connection
- SPP UUID for serial profile printers

### Implementing PrinterModule.java methods
- `discoverDevices()` — combining USB and BT results into a `WritableArray`
- `connect()` — determining transport type from deviceId, calling `open()`
- `printRaw()` — base64 decode, background thread execution, event emission
- `printZpl()` — UTF-8 encode, background thread, event emission
- Event emission via `DeviceEventManagerModule.RCTDeviceEventEmitter`

### Testing on Device
- Using `adb logcat` to trace native logs
- USB OTG cable setup for physical testing
- Common error codes and their causes

### Supported Printer Models (to be verified)
- Epson TM-T82X (80mm, USB)
- SNBC BTP-S80 (80mm, USB/BT)
- Zebra ZD220 (label, USB)
