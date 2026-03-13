package com.nukkad.printermodule;

import android.content.Context;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

import java.util.HashMap;
import java.util.Map;

/**
 * React Native bridge for Nukkad Shops Printer Module on Android.
 * Handles discovery, connection, and printing via USB transport.
 */
public class NukkadPrinterModule extends ReactContextBaseJavaModule {
  public static final String NAME = "NukkadPrinterModule";
  private static final String TAG = "NukkadPrinter";

  private final ReactApplicationContext reactContext;
  private final UsbManager usbManager;
  private final Map<String, PrinterDevice> connectedDevices = new HashMap<>();
  private boolean isDiscovering = false;

  public NukkadPrinterModule(ReactApplicationContext context) {
    super(context);
    this.reactContext = context;
    this.usbManager = (UsbManager) context.getSystemService(Context.USB_SERVICE);
  }

  @Override
  @NonNull
  public String getName() {
    return NAME;
  }

  @ReactMethod
  public void discoverPrinters(Promise promise) {
    try {
      WritableArray devices = Arguments.createArray();
      Map<String, UsbDevice> deviceList = usbManager.getDeviceList();

      for (UsbDevice device : deviceList.values()) {
        // Filter for printer-like USB devices (typical printer class 7)
        if (isPrinterDevice(device)) {
          WritableMap map = Arguments.createMap();
          map.putString("id", "usb-" + device.getVendorId() + "-" + device.getProductId());
          map.putString("name", device.getProductName());
          map.putInt("vendorId", device.getVendorId());
          map.putInt("productId", device.getProductId());
          map.putBoolean("isConnected", connectedDevices.containsKey(map.getString("id")));
          map.putString("manufacturer", device.getManufacturerName());
          map.putInt("usbClass", device.getDeviceClass());
          map.putInt("subClass", device.getDeviceSubclass());
          devices.pushMap(map);
        }
      }
      promise.resolve(devices);
    } catch (Exception e) {
      promise.reject("DISCOVERY_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void startDiscovery(Promise promise) {
    isDiscovering = true;
    promise.resolve(null);
  }

  @ReactMethod
  public void stopDiscovery(Promise promise) {
    isDiscovering = false;
    promise.resolve(null);
  }

  @ReactMethod
  public void connect(String deviceId, int vendorId, int productId, Promise promise) {
    try {
      Map<String, UsbDevice> deviceList = usbManager.getDeviceList();
      UsbDevice targetDevice = null;

      for (UsbDevice device : deviceList.values()) {
        if (device.getVendorId() == vendorId &&
            (productId == 0 || device.getProductId() == productId)) {
          targetDevice = device;
          break;
        }
      }

      if (targetDevice == null) {
        promise.reject("DEVICE_NOT_FOUND", "USB device not found");
        return;
      }

      // Request permission if not already granted
      if (!usbManager.hasPermission(targetDevice)) {
        // In production, use PendingIntent to request permission
        promise.reject("USB_PERMISSION_DENIED", "USB device permission required");
        return;
      }

      // Create and store printer device
      PrinterDevice printer = new PrinterDevice(deviceId, targetDevice);
      connectedDevices.put(deviceId, printer);

      sendEvent("device:connected", deviceId);
      promise.resolve(null);
    } catch (Exception e) {
      promise.reject("CONNECTION_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void disconnect(String deviceId, Promise promise) {
    try {
      PrinterDevice printer = connectedDevices.remove(deviceId);
      if (printer != null) {
        printer.close();
        sendEvent("device:disconnected", deviceId);
      }
      promise.resolve(null);
    } catch (Exception e) {
      promise.reject("DISCONNECT_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void getStatus(String deviceId, Promise promise) {
    try {
      PrinterDevice printer = connectedDevices.get(deviceId);
      if (printer == null) {
        promise.reject("DEVICE_NOT_CONNECTED", "Device not connected");
        return;
      }

      WritableMap status = Arguments.createMap();
      status.putBoolean("online", true);
      status.putBoolean("paperAvailable", true);
      status.putBoolean("coverOpen", false);
      status.putString("message", "Ready");
      status.putInt("queueDepth", 0);

      promise.resolve(status);
    } catch (Exception e) {
      promise.reject("STATUS_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void getCapabilities(String deviceId, Promise promise) {
    try {
      WritableMap cap = Arguments.createMap();
      cap.putBoolean("supportsReceipt", true);
      cap.putBoolean("supportsLabel", true);
      cap.putInt("paperWidthMm", 80);
      cap.putInt("maxLineWidth", 48);
      cap.putBoolean("supportsPaperCut", true);
      cap.putBoolean("supportsCashDrawer", true);
      cap.putBoolean("supportsImage", true);
      cap.putBoolean("supportsBarcode", true);
      cap.putBoolean("supportsQrCode", true);
      cap.putInt("maxImageWidth", 384);
      cap.putInt("dpi", 200);

      promise.resolve(cap);
    } catch (Exception e) {
      promise.reject("CAPABILITIES_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void printReceipt(String deviceId, String payloadJson, Promise promise) {
    try {
      PrinterDevice printer = connectedDevices.get(deviceId);
      if (printer == null) {
        promise.reject("DEVICE_NOT_CONNECTED", "Device not connected");
        return;
      }

      // Parse and print receipt (simplified - full implementation would render ESC/POS)
      ReceiptPrinterAdapter adapter = new ReceiptPrinterAdapter(printer);
      adapter.printReceipt(payloadJson);

      WritableMap result = Arguments.createMap();
      result.putString("jobId", "job-" + System.currentTimeMillis());
      result.putInt("copiesPrinted", 1);
      promise.resolve(result);
    } catch (Exception e) {
      promise.reject("PRINT_ERROR", e.getMessage(), e);
    }
  }

  @ReactMethod
  public void printLabel(String deviceId, String payloadJson, Promise promise) {
    try {
      PrinterDevice printer = connectedDevices.get(deviceId);
      if (printer == null) {
        promise.reject("DEVICE_NOT_CONNECTED", "Device not connected");
        return;
      }

      LabelPrinterAdapter adapter = new LabelPrinterAdapter(printer);
      adapter.printLabel(payloadJson);

      WritableMap result = Arguments.createMap();
      result.putString("jobId", "job-" + System.currentTimeMillis());
      result.putInt("copiesPrinted", 1);
      promise.resolve(result);
    } catch (Exception e) {
      promise.reject("PRINT_ERROR", e.getMessage(), e);
    }
  }

  private boolean isPrinterDevice(UsbDevice device) {
    // USB printer class is typically 7, or vendor-specific
    return device.getDeviceClass() == 7 ||
           device.getVendorId() == 0x0571 ||  // Epson
           device.getVendorId() == 0x04b8 ||  // Epson
           device.getVendorId() == 0x0493;    // Zebra
  }

  private void sendEvent(String eventName, String deviceId) {
    reactContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
        .emit(eventName, deviceId);
  }
}
