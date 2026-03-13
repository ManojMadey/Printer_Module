using System;
using System.IO;
using System.Threading.Tasks;
using Windows.Devices.Usb;
using Newtonsoft.Json.Linq;

namespace NukkadPrinterModule
{
    /// <summary>
    /// Windows label printer adapter.
    /// Handles barcode/label rendering for thermal label printers.
    /// </summary>
    public class WindowsLabelAdapter
    {
        private readonly UsbDevice _device;
        private readonly WindowsLabelRenderer _renderer;

        public WindowsLabelAdapter(UsbDevice device)
        {
            _device = device;
            _renderer = new WindowsLabelRenderer();
        }

        public async Task PrintLabel(string payloadJson)
        {
            try
            {
                var payload = JObject.Parse(payloadJson);
                var commands = _renderer.RenderLabel(payload);
                await SendToDevice(commands);
            }
            catch (Exception ex)
            {
                throw new Exception($"Failed to print label: {ex.Message}", ex);
            }
        }

        private async Task SendToDevice(byte[] data)
        {
            if (_device == null)
            {
                throw new Exception("USB device not initialized");
            }
            // In production: await _device.DefaultInterface.BulkOutPipes[0].OutputStream.WriteAsync(data.AsBuffer());
        }
    }
}
