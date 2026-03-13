using System;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using NukkadShops.PrinterModule.Transport;

namespace NukkadShops.PrinterModule.Adapter
{
    /// <summary>
    /// WindowsLabelAdapter — Windows adapter for ZPL-based label printers.
    ///
    /// Receives a ZPL command string from the TypeScript renderer and
    /// sends it to the label printer over the transport.
    ///
    /// TODO (Windows label track):
    ///   1. Accept ZPL string from the JS bridge
    ///   2. Encode to UTF-8 bytes (ZPL printers with ^CI27 support UTF-8)
    ///   3. Send via transport.SendAsync()
    ///   4. Add Dymo / Brother label SDK integration if ZPL is not supported
    ///   5. Implement status query via ZPL ~HS command
    /// </summary>
    public class WindowsLabelAdapter
    {
        private readonly IWindowsTransport _transport;

        public WindowsLabelAdapter(IWindowsTransport transport)
        {
            _transport = transport ?? throw new ArgumentNullException(nameof(transport));
        }

        /// <summary>
        /// Prints a ZPL label by encoding the command string and sending it to the printer.
        /// </summary>
        /// <param name="zplString">Complete ZPL label program (^XA...^XZ)</param>
        /// <param name="cancellationToken">Cancellation token</param>
        public async Task PrintZplAsync(string zplString, CancellationToken cancellationToken = default)
        {
            if (!_transport.IsOpen)
                throw new InvalidOperationException("Transport is not open.");

            if (string.IsNullOrWhiteSpace(zplString))
                throw new ArgumentException("ZPL string must not be empty.", nameof(zplString));

            byte[] zplBytes = Encoding.UTF8.GetBytes(zplString);
            await _transport.SendAsync(zplBytes, cancellationToken);
        }

        /// <summary>
        /// Sends a ZPL host status query (~HS) and returns the raw response bytes.
        /// </summary>
        /// <param name="timeoutMs">Response wait timeout in milliseconds</param>
        public async Task<byte[]> QueryStatusAsync(int timeoutMs = 1000)
        {
            if (!_transport.IsOpen) return Array.Empty<byte>();

            byte[] query = Encoding.ASCII.GetBytes("~HS\n");
            await _transport.SendAsync(query);
            return await _transport.ReceiveAsync(timeoutMs);
        }

        /// <summary>
        /// Sends a ZPL calibration command to re-detect label gaps after media change.
        /// </summary>
        public async Task CalibrateAsync(CancellationToken cancellationToken = default)
        {
            string calibrateZpl = "^XA\n^JU\n^XZ\n";
            await PrintZplAsync(calibrateZpl, cancellationToken);
        }
    }
}
