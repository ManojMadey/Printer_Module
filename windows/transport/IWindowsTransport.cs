using System;
using System.Threading;
using System.Threading.Tasks;

namespace NukkadShops.PrinterModule.Transport
{
    /// <summary>
    /// IWindowsTransport — C# transport interface for the Nukkad printer module on Windows.
    ///
    /// Mirrors the TypeScript ITransport contract at the native layer.
    /// Implementations use Windows.Devices.Usb, Windows.Devices.Bluetooth,
    /// or System.Net.Sockets (TCP) depending on the connection type.
    /// </summary>
    public interface IWindowsTransport : IDisposable
    {
        /// <summary>
        /// Opens a connection to the device at the given address.
        /// </summary>
        /// <param name="address">Device address (USB device path, BT MAC, IP:port)</param>
        /// <param name="cancellationToken">Cancellation token</param>
        Task OpenAsync(string address, CancellationToken cancellationToken = default);

        /// <summary>
        /// Closes the active connection and releases all managed resources.
        /// </summary>
        Task CloseAsync();

        /// <summary>
        /// Sends raw bytes to the connected device.
        /// </summary>
        /// <param name="data">Byte array (ESC/POS commands, ZPL string bytes, etc.)</param>
        /// <param name="cancellationToken">Cancellation token</param>
        Task SendAsync(byte[] data, CancellationToken cancellationToken = default);

        /// <summary>
        /// Returns true if the transport channel is currently open.
        /// </summary>
        bool IsOpen { get; }

        /// <summary>
        /// Optional: reads response bytes from the device.
        /// Returns an empty array if no data is received within the timeout.
        /// </summary>
        /// <param name="timeoutMs">Maximum time to wait in milliseconds</param>
        Task<byte[]> ReceiveAsync(int timeoutMs = 1000);
    }
}
