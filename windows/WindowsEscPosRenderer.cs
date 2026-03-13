using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using Newtonsoft.Json.Linq;

namespace NukkadPrinterModule
{
    /// <summary>
    /// ESC/POS renderer for Windows thermal receipt printers.
    /// Converts normalized receipt JSON to ESC/POS byte commands.
    /// </summary>
    public class WindowsEscPosRenderer
    {
        // ESC/POS command bytes
        private static readonly byte[] INIT = { 27, 64 };
        private static readonly byte[] ALIGN_CENTER = { 27, 97, 1 };
        private static readonly byte[] ALIGN_LEFT = { 27, 97, 0 };
        private static readonly byte[] BOLD_ON = { 27, 69, 1 };
        private static readonly byte[] BOLD_OFF = { 27, 69, 0 };
        private static readonly byte[] FONT_LARGE = { 27, 33, 3 };
        private static readonly byte[] FONT_NORMAL = { 27, 33, 1 };
        private static readonly byte[] CUT_PAPER = { 29, 86, 0 };
        private static readonly byte[] LINEFEED = { 10 };

        public byte[] RenderReceipt(JObject payload)
        {
            using (var ms = new MemoryStream())
            {
                ms.Write(INIT, 0, INIT.Length);
                ms.Write(LINEFEED, 0, LINEFEED.Length);

                // Header
                if (payload["header"] != null)
                {
                    RenderHeader((JObject)payload["header"], ms);
                }

                // Items
                if (payload["items"] != null)
                {
                    RenderItems((JArray)payload["items"], ms);
                }

                // Totals
                if (payload["totals"] != null)
                {
                    RenderTotals((JObject)payload["totals"], ms);
                }

                // Footer
                if (payload["footer"] != null)
                {
                    RenderFooter((JObject)payload["footer"], ms);
                }

                // Cut
                ms.Write(CUT_PAPER, 0, CUT_PAPER.Length);
                ms.Write(LINEFEED, 0, LINEFEED.Length);

                return ms.ToArray();
            }
        }

        private void RenderHeader(JObject header, MemoryStream ms)
        {
            ms.Write(ALIGN_CENTER, 0, ALIGN_CENTER.Length);

            if (header["storeName"] != null)
            {
                ms.Write(FONT_LARGE, 0, FONT_LARGE.Length);
                ms.Write(BOLD_ON, 0, BOLD_ON.Length);
                var storeName = header["storeName"].ToString();
                ms.Write(Encoding.UTF8.GetBytes(storeName), 0, Encoding.UTF8.GetByteCount(storeName));
                ms.Write(BOLD_OFF, 0, BOLD_OFF.Length);
                ms.Write(FONT_NORMAL, 0, FONT_NORMAL.Length);
                ms.Write(LINEFEED, 0, LINEFEED.Length);
            }

            if (header["storeAddress"] != null)
            {
                var addr = header["storeAddress"].ToString();
                ms.Write(Encoding.UTF8.GetBytes(addr), 0, Encoding.UTF8.GetByteCount(addr));
                ms.Write(LINEFEED, 0, LINEFEED.Length);
            }

            var line = new string('-', 48);
            ms.Write(Encoding.UTF8.GetBytes(line), 0, Encoding.UTF8.GetByteCount(line));
            ms.Write(LINEFEED, 0, LINEFEED.Length);
        }

        private void RenderItems(JArray items, MemoryStream ms)
        {
            ms.Write(ALIGN_LEFT, 0, ALIGN_LEFT.Length);

            foreach (var item in items)
            {
                var itemObj = (JObject)item;
                var name = itemObj["name"]?.ToString() ?? "";
                var qty = itemObj["quantity"]?.Value<double>() ?? 0;
                var total = itemObj["totalPrice"]?.Value<double>() ?? 0;

                var line = string.Format("{0,-30} {1,3:F0} {2,7:F2}",
                    name.Substring(0, Math.Min(30, name.Length)), qty, total);

                ms.Write(Encoding.UTF8.GetBytes(line), 0, Encoding.UTF8.GetByteCount(line));
                ms.Write(LINEFEED, 0, LINEFEED.Length);
            }

            var separator = new string('-', 48);
            ms.Write(Encoding.UTF8.GetBytes(separator), 0, Encoding.UTF8.GetByteCount(separator));
            ms.Write(LINEFEED, 0, LINEFEED.Length);
        }

        private void RenderTotals(JObject totals, MemoryStream ms)
        {
            ms.Write(BOLD_ON, 0, BOLD_ON.Length);
            ms.Write(FONT_LARGE, 0, FONT_LARGE.Length);

            var grandTotal = totals["grandTotal"]?.Value<double>() ?? 0;
            var line = string.Format("Total: {0,8:F2}", grandTotal);

            ms.Write(Encoding.UTF8.GetBytes(line), 0, Encoding.UTF8.GetByteCount(line));
            ms.Write(BOLD_OFF, 0, BOLD_OFF.Length);
            ms.Write(FONT_NORMAL, 0, FONT_NORMAL.Length);
            ms.Write(LINEFEED, 0, LINEFEED.Length);
        }

        private void RenderFooter(JObject footer, MemoryStream ms)
        {
            ms.Write(ALIGN_CENTER, 0, ALIGN_CENTER.Length);

            if (footer["thankYouMessage"] != null)
            {
                var msg = footer["thankYouMessage"].ToString();
                ms.Write(Encoding.UTF8.GetBytes(msg), 0, Encoding.UTF8.GetByteCount(msg));
                ms.Write(LINEFEED, 0, LINEFEED.Length);
            }

            ms.Write(LINEFEED, 0, LINEFEED.Length);
            ms.Write(LINEFEED, 0, LINEFEED.Length);
        }
    }
}
