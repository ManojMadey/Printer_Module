package com.nukkad.printermodule.transport;

import java.io.IOException;

/**
 * ITransport — Java transport interface for the Nukkad printer module.
 *
 * Mirrors the TypeScript ITransport contract at the native layer.
 * All blocking I/O methods must be called from a background thread.
 */
public interface ITransport {

    /**
     * Opens a connection to the device at the given address.
     *
     * @param address Device address (USB device path, BT MAC address, IP:port)
     * @throws IOException if the connection cannot be established
     */
    void open(String address) throws IOException;

    /**
     * Closes the active connection and releases any held resources.
     *
     * @throws IOException if an error occurs during close
     */
    void close() throws IOException;

    /**
     * Sends raw bytes to the connected device.
     *
     * @param data Byte array of print commands (ESC/POS, ZPL, etc.)
     * @throws IOException if the write fails or the connection is lost
     */
    void send(byte[] data) throws IOException;

    /**
     * Returns true if the transport channel is currently open.
     */
    boolean isOpen();

    /**
     * Optional: read response bytes from the device (for status polling).
     *
     * @param timeoutMs Maximum time to wait in milliseconds
     * @return Received bytes, or an empty array if no data within timeout
     * @throws IOException if a read error occurs
     */
    default byte[] receive(int timeoutMs) throws IOException {
        return new byte[0];
    }
}
