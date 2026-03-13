using System;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using NukkadShops.PrinterModule.Transport;

namespace NukkadShops.PrinterModule.Adapter
{
    /// <summary>
    /// WindowsReceiptAdapter — Windows adapter for 3-inch thermal receipt printers.
    ///
    /// Receives a pre-rendered ESC/POS byte array from the TypeScript layer
    /// (via the RN bridge) and sends it to the printer over the transport.
    ///
    /// TODO (Windows receipt track):
    ///   1. Decode the base64 string received from the JS bridge
    ///   2. Optionally check printer status before sending
    ///   3. Send bytes via transport.SendAsync()
    ///   4. Emit RN events for job lifecycle (started / completed / failed)
    ///   5. Consider using Windows.Graphics.Printing for GDI print path
    /// </summary>
    public class WindowsReceiptAdapter
    {
        private readonly IWindowsTransport _transport;

        public WindowsReceiptAdapter(IWindowsTransport transport)
        {
            _transport = transport ?? throw new ArgumentNullException(nameof(transport));
        }

        /// <summary>
        /// Sends pre-rendered ESC/POS bytes to the connected receipt printer.
        /// </summary>
        /// <param name="escPosBytes">Raw ESC/POS command bytes from the TypeScript renderer</param>
        /// <param name="cancellationToken">Cancellation token</param>
        public async Task PrintAsync(byte[] escPosBytes, CancellationToken cancellationToken = default)
        {
            if (!_transport.IsOpen)
                throw new InvalidOperationException("Transport is not open.");

            if (escPosBytes == null || escPosBytes.Length == 0)
                throw new ArgumentException("ESC/POS byte array must not be empty.", nameof(escPosBytes));

            await _transport.SendAsync(escPosBytes, cancellationToken);
        }

        /// <summary>
        /// Sends the ESC/POS initialize command (ESC @) to reset the printer.
        /// </summary>
        public async Task InitializePrinterAsync(CancellationToken cancellationToken = default)
        {
            // ESC @ — Initialize printer
            byte[] initCmd = new byte[] { 0x1B, 0x40 };
            await _transport.SendAsync(initCmd, cancellationToken);
        }

        /// <summary>
        /// Sends a paper-cut command (GS V 1 — partial cut).
        /// </summary>
        public async Task CutPaperAsync(CancellationToken cancellationToken = default)
        {
            byte[] cutCmd = new byte[] { 0x1D, 0x56, 0x01 };
            await _transport.SendAsync(cutCmd, cancellationToken);
        }

        /// <summary>
        /// Feeds n blank lines before cutting.
        /// </summary>
        public async Task FeedLinesAsync(int lines, CancellationToken cancellationToken = default)
        {
            // ESC d n — Print and feed n lines
            byte[] feedCmd = new byte[] { 0x1B, 0x64, (byte)lines };
            await _transport.SendAsync(feedCmd, cancellationToken);
        }
    }
}
