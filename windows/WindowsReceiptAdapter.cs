using System;
using System.IO;
using System.Threading.Tasks;
using Windows.Devices.Usb;
using Newtonsoft.Json.Linq;

namespace NukkadPrinterModule
{
    /// <summary>
    /// Windows receipt printer adapter.
    /// Handles ESC/POS rendering and transmission for thermal receipt printers.
    /// </summary>
    public class WindowsReceiptAdapter
    {
        private readonly UsbDevice _device;
        private readonly WindowsEscPosRenderer _renderer;

        public WindowsReceiptAdapter(UsbDevice device)
        {
            _device = device;
            _renderer = new WindowsEscPosRenderer();
        }

        public async Task PrintReceipt(string payloadJson)
        {
            try
            {
                var payload = JObject.Parse(payloadJson);
                var commands = _renderer.RenderReceipt(payload);
                await SendToDevice(commands);
            }
            catch (Exception ex)
            {
                throw new Exception($"Failed to print receipt: {ex.Message}", ex);
            }
        }

        private async Task SendToDevice(byte[] data)
        {
            // Simplified - real implementation would use UsbBulkOutPipe
            // and handle async transmission
            if (_device == null)
            {
                throw new Exception("USB device not initialized");
            }
            // In production: await _device.DefaultInterface.BulkOutPipes[0].OutputStream.WriteAsync(data.AsBuffer());
        }
    }
}
