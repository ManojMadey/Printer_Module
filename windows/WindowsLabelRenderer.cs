using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using Newtonsoft.Json.Linq;

namespace NukkadPrinterModule
{
    /// <summary>
    /// Label renderer for Windows thermal label printers.
    /// Renders barcode and label data to device commands.
    /// </summary>
    public class WindowsLabelRenderer
    {
        public byte[] RenderLabel(JObject payload)
        {
            using (var ms = new MemoryStream())
            {
                // Initialize
                ms.WriteByte(27);
                ms.WriteByte(64);

                // Barcode
                if (payload["barcode"] != null)
                {
                    var barcode = payload["barcode"].ToString();
                    var barcodeType = payload["barcodeType"]?.ToString() ?? "code128";

                    // ESC/POS barcode commands (simplified)
                    ms.WriteByte(29);
                    ms.WriteByte(107);
                    ms.WriteByte(4); // Code128
                    ms.WriteByte((byte)barcode.Length);
                    ms.Write(Encoding.UTF8.GetBytes(barcode), 0, Encoding.UTF8.GetByteCount(barcode));
                    ms.WriteByte(10); // Linefeed
                }

                // Product name
                if (payload["productName"] != null)
                {
                    ms.WriteByte(27);
                    ms.WriteByte(97);
                    ms.WriteByte(1); // Center align

                    var productName = payload["productName"].ToString();
                    ms.Write(Encoding.UTF8.GetBytes(productName), 0, Encoding.UTF8.GetByteCount(productName));
                    ms.WriteByte(10);
                }

                // MRP
                if (payload["mrp"] != null)
                {
                    var mrp = payload["mrp"].Value<double>();
                    var priceStr = $"₹{mrp:F2}";

                    ms.WriteByte(27);
                    ms.WriteByte(97);
                    ms.WriteByte(1); // Center align

                    ms.Write(Encoding.UTF8.GetBytes(priceStr), 0, Encoding.UTF8.GetByteCount(priceStr));
                    ms.WriteByte(10);
                }

                // Cut
                ms.WriteByte(29);
                ms.WriteByte(86);
                ms.WriteByte(0);

                return ms.ToArray();
            }
        }
    }
}
