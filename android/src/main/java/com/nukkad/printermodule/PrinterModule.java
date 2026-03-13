package com.nukkad.printermodule;

import android.util.Base64;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.nukkad.printermodule.adapter.LabelPrinterAdapter;
import com.nukkad.printermodule.adapter.ReceiptPrinterAdapter;
import com.nukkad.printermodule.transport.UsbTransport;

/**
 * PrinterModule — React Native NativeModule for Android.
 *
 * Exposes printer operations to the JavaScript layer via the RN bridge.
 * Method implementations delegate to ReceiptPrinterAdapter / LabelPrinterAdapter
 * and UsbTransport (or BluetoothTransport / TcpTransport as needed).
 *
 * All blocking operations (connect, print) must be dispatched to a background
 * executor to avoid blocking the JS thread. Use Promise to return results.
 *
 * TODO (Android native track — see each method for specifics):
 *  - Wire up UsbTransport initialization
 *  - Implement device discovery using UsbManager
 *  - Implement Bluetooth discovery using BluetoothAdapter
 *  - Send DeviceEventEmitter events for printer lifecycle
 */
public class PrinterModule extends ReactContextBaseJavaModule {

    public static final String MODULE_NAME = "PrinterModule";

    private final ReactApplicationContext reactContext;
    private UsbTransport usbTransport;
    private ReceiptPrinterAdapter receiptAdapter;
    private LabelPrinterAdapter labelAdapter;

    public PrinterModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @NonNull
    @Override
    public String getName() {
        return MODULE_NAME;
    }

    /**
     * Called by JS: PrinterModule.initialize()
     * Prepares the transport layer and native adapters.
     */
    @ReactMethod
    public void initialize(Promise promise) {
        try {
            // TODO: Initialize USB transport
            // usbTransport = new UsbTransport(reactContext);
            // receiptAdapter = new ReceiptPrinterAdapter(usbTransport);
            // labelAdapter = new LabelPrinterAdapter(usbTransport);
            promise.resolve(null);
        } catch (Exception e) {
            promise.reject("NOT_INITIALIZED", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.discoverDevices(timeoutMs)
     * Returns a JS array of printer device objects.
     *
     * TODO: Enumerate USB devices via UsbManager and Bluetooth via BluetoothAdapter.
     */
    @ReactMethod
    public void discoverDevices(int timeoutMs, Promise promise) {
        try {
            // TODO:
            // 1. Enumerate USB printers: UsbManager.getDeviceList()
            // 2. Enumerate Bluetooth printers: BluetoothAdapter.getBondedDevices()
            // 3. Build WritableArray of device maps
            // 4. promise.resolve(deviceArray)
            promise.reject("NOT_IMPLEMENTED", "discoverDevices not yet implemented");
        } catch (Exception e) {
            promise.reject("UNKNOWN", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.connect(deviceId)
     * Establishes a transport connection to the identified printer.
     *
     * TODO: Open UsbTransport or BluetoothTransport based on deviceId prefix.
     */
    @ReactMethod
    public void connect(String deviceId, Promise promise) {
        try {
            // TODO:
            // 1. Determine transport type from deviceId (USB vs BT vs TCP)
            // 2. usbTransport.open(deviceId)
            // 3. Emit 'PrinterConnected' event to JS
            promise.reject("NOT_IMPLEMENTED", "connect not yet implemented");
        } catch (Exception e) {
            promise.reject("CONNECTION_FAILED", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.disconnect()
     */
    @ReactMethod
    public void disconnect(Promise promise) {
        try {
            if (usbTransport != null && usbTransport.isOpen()) {
                usbTransport.close();
            }
            // TODO: emit 'PrinterDisconnected' event
            promise.resolve(null);
        } catch (Exception e) {
            promise.reject("UNKNOWN", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.getStatus()
     * Returns a string representation of the current printer status.
     *
     * TODO: Poll the printer using DLE EOT or vendor status command.
     */
    @ReactMethod
    public void getStatus(Promise promise) {
        // TODO: query printer status
        if (usbTransport == null || !usbTransport.isOpen()) {
            promise.resolve("Disconnected");
        } else {
            promise.resolve("Idle");
        }
    }

    /**
     * Called by JS: PrinterModule.printRaw(base64Data, jobId)
     * Sends pre-rendered ESC/POS bytes (base64-encoded from the TS renderer).
     *
     * TODO: decode base64, call receiptAdapter.print(), emit job events.
     */
    @ReactMethod
    public void printRaw(String base64Data, String jobId, Promise promise) {
        try {
            if (receiptAdapter == null) {
                promise.reject("NOT_INITIALIZED", "Adapter not initialized");
                return;
            }

            // TODO:
            // 1. byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
            // 2. Emit PrinterJobStarted event
            // 3. receiptAdapter.print(bytes)  ← run on background thread
            // 4. Emit PrinterJobCompleted event
            // 5. Build result map and promise.resolve(resultMap)

            emitEvent("PrinterJobStarted", createJobEvent(jobId, "receipt"));
            // placeholder success
            WritableMap result = Arguments.createMap();
            result.putString("jobId", jobId);
            result.putBoolean("success", false);
            result.putString("error", "printRaw not yet implemented");
            promise.resolve(result);

        } catch (Exception e) {
            promise.reject("NATIVE_ERROR", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.printZpl(zplString, jobId)
     * Sends a ZPL label command string directly to the label printer.
     *
     * TODO: call labelAdapter.printZpl(), emit job events.
     */
    @ReactMethod
    public void printZpl(String zplString, String jobId, Promise promise) {
        try {
            if (labelAdapter == null) {
                promise.reject("NOT_INITIALIZED", "Adapter not initialized");
                return;
            }

            // TODO:
            // 1. Emit PrinterJobStarted event
            // 2. labelAdapter.printZpl(zplString)  ← run on background thread
            // 3. Emit PrinterJobCompleted event
            // 4. promise.resolve(resultMap)

            WritableMap result = Arguments.createMap();
            result.putString("jobId", jobId);
            result.putBoolean("success", false);
            result.putString("error", "printZpl not yet implemented");
            promise.resolve(result);

        } catch (Exception e) {
            promise.reject("NATIVE_ERROR", e.getMessage(), e);
        }
    }

    /**
     * Called by JS: PrinterModule.cancelJob(jobId)
     * Attempts to cancel an in-flight print job.
     *
     * TODO: Most thermal printers do not support mid-job cancellation.
     * Consider cutting the paper and re-initializing as a workaround.
     */
    @ReactMethod
    public void cancelJob(String jobId, Promise promise) {
        // TODO: implement cancellation if hardware supports it
        promise.resolve(false);
    }

    // ── Private helpers ────────────────────────────────────────────────────────

    private void emitEvent(String eventName, WritableMap params) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
            .emit(eventName, params);
    }

    private WritableMap createJobEvent(String jobId, String jobType) {
        WritableMap event = Arguments.createMap();
        event.putString("jobId", jobId);
        event.putString("jobType", jobType);
        event.putDouble("timestamp", System.currentTimeMillis());
        return event;
    }
}
