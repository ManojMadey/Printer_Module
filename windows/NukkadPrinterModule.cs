using Microsoft.ReactNative.Managed;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Windows.Foundation;
using Windows.Devices.Usb;
using Windows.Devices.Enumeration;

namespace NukkadPrinterModule
{
    /// <summary>
    /// Windows (UWP/WinUI) implementation of the Nukkad Printer Module.
    /// Handles USB printer discovery, connection, and printing.
    /// </summary>
    [ReactModule]
    public class NukkadPrinterModuleWindows
    {
        private readonly ReactContext _reactContext;
        private readonly Dictionary<string, PrinterDeviceWrapper> _connectedDevices;
        private bool _isDiscovering = false;

        [ReactContext]
        public ReactContext ReactContext { get; set; }

        public NukkadPrinterModuleWindows(ReactContext context)
        {
            _reactContext = context;
            _connectedDevices = new Dictionary<string, PrinterDeviceWrapper>();
        }

        [ReactMethod]
        public async void DiscoverPrinters(IReactPromise<JSValueObject> promise)
        {
            try
            {
                var devices = new JSValueArray();
                var selector = "System.Devices.InterfaceClassGuid:=\"{28D64652-A8A0-4CFF-A768-15AC151109DC}\"";
                var deviceCollection = await DeviceInformation.FindAllAsync(selector);

                foreach (var device in deviceCollection)
                {
                    try
                    {
                        var usbDevice = await UsbDevice.FromIdAsync(device.Id);
                        if (usbDevice != null && IsPrinterDevice(usbDevice))
                        {
                            var map = new JSValueObject
                            {
                                { "id", $"usb-{usbDevice.VendorId:X4}-{usbDevice.ProductId:X4}" },
                                { "name", device.Name },
                                { "vendorId", (double)usbDevice.VendorId },
                                { "productId", (double)usbDevice.ProductId },
                                { "manufacturer", usbDevice.DeviceDescriptor.ManufacturerStringIndex.ToString() },
                                { "isConnected", _connectedDevices.ContainsKey(device.Id) },
                                { "portName", device.Id },
                                { "driverName", "USB" }
                            };
                            devices.Add(map);
                        }
                    }
                    catch (Exception ex)
                    {
                        // Log and continue with next device
                    }
                }

                promise.Resolve(devices);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void StartDiscovery(IReactPromise<JSValue> promise)
        {
            _isDiscovering = true;
            promise.Resolve(JSValue.Null);
        }

        [ReactMethod]
        public async void StopDiscovery(IReactPromise<JSValue> promise)
        {
            _isDiscovering = false;
            promise.Resolve(JSValue.Null);
        }

        [ReactMethod]
        public async void Connect(string deviceId, string transport, string portName, IReactPromise<JSValue> promise)
        {
            try
            {
                var devices = await DeviceInformation.FindAllAsync();
                var targetDevice = devices.FirstOrDefault(d => d.Id == deviceId || d.Id.Contains(portName));

                if (targetDevice == null)
                {
                    promise.Reject(new ReactError { Message = "Device not found" });
                    return;
                }

                var usbDevice = await UsbDevice.FromIdAsync(targetDevice.Id);
                if (usbDevice == null)
                {
                    promise.Reject(new ReactError { Message = "Failed to open USB device" });
                    return;
                }

                var wrapper = new PrinterDeviceWrapper { Device = usbDevice, DeviceId = deviceId };
                _connectedDevices[deviceId] = wrapper;

                EmitEvent("device:connected", deviceId);
                promise.Resolve(JSValue.Null);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void Disconnect(string deviceId, IReactPromise<JSValue> promise)
        {
            try
            {
                if (_connectedDevices.TryRemove(deviceId, out var wrapper))
                {
                    wrapper.Device?.Dispose();
                    EmitEvent("device:disconnected", deviceId);
                }
                promise.Resolve(JSValue.Null);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void GetStatus(string deviceId, IReactPromise<JSValueObject> promise)
        {
            try
            {
                if (!_connectedDevices.ContainsKey(deviceId))
                {
                    promise.Reject(new ReactError { Message = "Device not connected" });
                    return;
                }

                var status = new JSValueObject
                {
                    { "online", true },
                    { "paperAvailable", true },
                    { "coverOpen", false },
                    { "message", "Ready" },
                    { "queueDepth", 0.0 }
                };

                promise.Resolve(status);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void GetCapabilities(string deviceId, IReactPromise<JSValueObject> promise)
        {
            try
            {
                var capabilities = new JSValueObject
                {
                    { "supportsReceipt", true },
                    { "supportsLabel", true },
                    { "paperWidthMm", 80.0 },
                    { "maxLineWidth", 48.0 },
                    { "supportsPaperCut", true },
                    { "supportsCashDrawer", true },
                    { "supportsImage", true },
                    { "supportsBarcode", true },
                    { "supportsQrCode", true },
                    { "maxImageWidth", 384.0 },
                    { "dpi", 200.0 }
                };

                promise.Resolve(capabilities);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void PrintReceipt(string deviceId, string payloadJson, IReactPromise<JSValueObject> promise)
        {
            try
            {
                if (!_connectedDevices.ContainsKey(deviceId))
                {
                    promise.Reject(new ReactError { Message = "Device not connected" });
                    return;
                }

                var wrapper = _connectedDevices[deviceId];
                var adapter = new WindowsReceiptAdapter(wrapper.Device);
                await adapter.PrintReceipt(payloadJson);

                var result = new JSValueObject
                {
                    { "jobId", $"win-job-{DateTime.Now.Ticks}" },
                    { "copiesPrinted", 1.0 }
                };

                promise.Resolve(result);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        [ReactMethod]
        public async void PrintLabel(string deviceId, string payloadJson, IReactPromise<JSValueObject> promise)
        {
            try
            {
                if (!_connectedDevices.ContainsKey(deviceId))
                {
                    promise.Reject(new ReactError { Message = "Device not connected" });
                    return;
                }

                var wrapper = _connectedDevices[deviceId];
                var adapter = new WindowsLabelAdapter(wrapper.Device);
                await adapter.PrintLabel(payloadJson);

                var result = new JSValueObject
                {
                    { "jobId", $"win-job-{DateTime.Now.Ticks}" },
                    { "copiesPrinted", 1.0 }
                };

                promise.Resolve(result);
            }
            catch (Exception ex)
            {
                promise.Reject(new ReactError { Message = ex.Message });
            }
        }

        private bool IsPrinterDevice(UsbDevice device)
        {
            var vendorId = device.VendorId;
            return vendorId == 0x0571 ||   // Epson
                   vendorId == 0x04B8 ||   // Epson
                   vendorId == 0x0493;     // Zebra
        }

        private void EmitEvent(string eventName, string data)
        {
            _reactContext?.EmitJSEvent("PrinterEvent", new JSValueObject
            {
                { "eventName", eventName },
                { "data", data }
            });
        }

        /// <summary>
        /// Wrapper for USB device with tracking.
        /// </summary>
        private class PrinterDeviceWrapper
        {
            public string DeviceId { get; set; }
            public UsbDevice Device { get; set; }
        }
    }
}
