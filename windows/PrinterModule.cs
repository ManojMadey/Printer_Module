using Microsoft.ReactNative.Managed;
using NukkadShops.PrinterModule.Adapter;
using NukkadShops.PrinterModule.Transport;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace NukkadShops.PrinterModule
{
    /// <summary>
    /// PrinterModule — React Native Windows NativeModule for the Nukkad printer SDK.
    ///
    /// Exposes printer operations to the JavaScript layer via the RN Windows bridge.
    /// Uses Microsoft.ReactNative.Managed (codegen-free, attribute-based) approach.
    ///
    /// Registration:
    ///   Add `[ReactModule("WindowsPrinterModule")]` and register this class in
    ///   your ReactNativeHost's PackageProviders list.
    ///
    /// TODO (Windows native track — see each method):
    ///   - Wire UsbWindowsTransport initialization
    ///   - Implement device discovery via Windows.Devices.Enumeration.DeviceInformation
    ///   - Emit ReactNative events for printer lifecycle
    ///   - Add Windows.Devices.Bluetooth discovery for BT printers
    /// </summary>
    [ReactModule("WindowsPrinterModule")]
    internal sealed class PrinterModule
    {
        private UsbWindowsTransport? _usbTransport;
        private WindowsReceiptAdapter? _receiptAdapter;
        private WindowsLabelAdapter? _labelAdapter;

        // Event emitter for sending events from native to JS
        private ReactContext? _reactContext;

        [ReactInitializer]
        public void Initialize(ReactContext reactContext)
        {
            _reactContext = reactContext;
        }

        // ── Lifecycle ─────────────────────────────────────────────────────────

        /// <summary>
        /// JS: WindowsPrinterModule.initialize()
        /// Prepares the transport and adapter instances.
        /// </summary>
        [ReactMethod("initialize")]
        public void Initialize(IReactPromise<object?> promise)
        {
            try
            {
                // TODO:
                // _usbTransport = new UsbWindowsTransport();
                // _receiptAdapter = new WindowsReceiptAdapter(_usbTransport);
                // _labelAdapter = new WindowsLabelAdapter(_usbTransport);
                promise.Resolve(null);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        // ── Discovery ─────────────────────────────────────────────────────────

        /// <summary>
        /// JS: WindowsPrinterModule.enumeratePrinters(timeoutMs)
        /// Discovers printers via Windows.Devices.Enumeration.
        ///
        /// TODO: Use DeviceInformation.FindAllAsync() with an AQS query for
        ///       printer class devices. Return a JS array of device maps.
        /// </summary>
        [ReactMethod("enumeratePrinters")]
        public void EnumeratePrinters(int timeoutMs, IReactPromise<IList<IDictionary<string, object>>> promise)
        {
            promise.Reject(new ReactError { Message = "enumeratePrinters not yet implemented" });
        }

        // ── Connection ────────────────────────────────────────────────────────

        /// <summary>
        /// JS: WindowsPrinterModule.openPrinter(deviceId)
        ///
        /// TODO: Call _usbTransport.OpenAsync(deviceId).
        ///       Emit 'PrinterConnected' event on success.
        /// </summary>
        [ReactMethod("openPrinter")]
        public void OpenPrinter(string deviceId, IReactPromise<object?> promise)
        {
            promise.Reject(new ReactError { Message = "openPrinter not yet implemented" });
        }

        /// <summary>
        /// JS: WindowsPrinterModule.closePrinter()
        /// </summary>
        [ReactMethod("closePrinter")]
        public async void ClosePrinter(IReactPromise<object?> promise)
        {
            try
            {
                if (_usbTransport?.IsOpen == true)
                {
                    await _usbTransport.CloseAsync();
                }
                promise.Resolve(null);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        // ── Status ────────────────────────────────────────────────────────────

        /// <summary>
        /// JS: WindowsPrinterModule.getPrinterStatus()
        ///
        /// TODO: Poll printer status via DLE EOT or ZPL ~HS.
        /// </summary>
        [ReactMethod("getPrinterStatus")]
        public void GetPrinterStatus(IReactPromise<string> promise)
        {
            bool open = _usbTransport?.IsOpen ?? false;
            promise.Resolve(open ? "Idle" : "Disconnected");
        }

        // ── Printing ──────────────────────────────────────────────────────────

        /// <summary>
        /// JS: WindowsPrinterModule.sendRawData(base64Data, jobId)
        /// Decodes base64 ESC/POS bytes and sends them to the printer.
        ///
        /// TODO:
        ///   1. Convert base64 → byte[]
        ///   2. Emit PrinterJobStarted event
        ///   3. await _receiptAdapter.PrintAsync(bytes)
        ///   4. Emit PrinterJobCompleted event
        ///   5. Resolve with result map
        /// </summary>
        [ReactMethod("sendRawData")]
        public void SendRawData(string base64Data, string jobId, IReactPromise<IDictionary<string, object>> promise)
        {
            var result = new Dictionary<string, object>
            {
                { "jobId", jobId },
                { "success", false },
                { "error", "sendRawData not yet implemented" },
            };
            promise.Resolve(result);
        }

        /// <summary>
        /// JS: WindowsPrinterModule.sendZpl(zplString, jobId)
        ///
        /// TODO:
        ///   1. Emit PrinterJobStarted event
        ///   2. await _labelAdapter.PrintZplAsync(zplString)
        ///   3. Emit PrinterJobCompleted event
        ///   4. Resolve with result map
        /// </summary>
        [ReactMethod("sendZpl")]
        public void SendZpl(string zplString, string jobId, IReactPromise<IDictionary<string, object>> promise)
        {
            var result = new Dictionary<string, object>
            {
                { "jobId", jobId },
                { "success", false },
                { "error", "sendZpl not yet implemented" },
            };
            promise.Resolve(result);
        }

        /// <summary>
        /// JS: WindowsPrinterModule.cancelJob(jobId)
        /// </summary>
        [ReactMethod("cancelJob")]
        public void CancelJob(string jobId, IReactPromise<bool> promise)
        {
            // TODO: attempt to cancel via Windows spooler if job is queued
            promise.Resolve(false);
        }

        // ── Events emitted TO JavaScript ──────────────────────────────────────

        [ReactEvent("PrinterConnected")]
        public Action<IDictionary<string, object>>? OnPrinterConnected { get; set; }

        [ReactEvent("PrinterDisconnected")]
        public Action<IDictionary<string, object>>? OnPrinterDisconnected { get; set; }

        [ReactEvent("PrinterJobStarted")]
        public Action<IDictionary<string, object>>? OnJobStarted { get; set; }

        [ReactEvent("PrinterJobCompleted")]
        public Action<IDictionary<string, object>>? OnJobCompleted { get; set; }

        [ReactEvent("PrinterJobFailed")]
        public Action<IDictionary<string, object>>? OnJobFailed { get; set; }
    }
}
