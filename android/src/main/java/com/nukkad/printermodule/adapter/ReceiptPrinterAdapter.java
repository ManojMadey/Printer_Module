package com.nukkad.printermodule.adapter;

import com.nukkad.printermodule.transport.ITransport;

import java.io.IOException;

/**
 * ReceiptPrinterAdapter — Android adapter for 3-inch thermal receipt printers.
 *
 * Responsibilities:
 *  1. Accept a raw ESC/POS byte array (produced by the TypeScript renderer)
 *  2. Deliver it to the printer via the provided ITransport
 *  3. Optionally poll printer status before/after transmission
 *
 * The ESC/POS byte stream is constructed by AndroidReceiptRenderer on the
 * TypeScript side and passed across the React Native bridge as a base64
 * string, then decoded back to bytes here before transmission.
 *
 * TODO (Android receipt track):
 *  1. Decode base64 string from RN bridge to byte[]
 *  2. Call transport.send(bytes)
 *  3. Poll printer status (DLE EOT n command) if hardware supports it
 *  4. Emit React Native events for jobStarted / jobCompleted / jobFailed
 */
public class ReceiptPrinterAdapter {

    private final ITransport transport;

    public ReceiptPrinterAdapter(ITransport transport) {
        this.transport = transport;
    }

    /**
     * Prints the given ESC/POS byte stream to the connected printer.
     *
     * Must be called from a background thread (performs blocking I/O).
     *
     * @param escPosBytes  Raw ESC/POS command bytes
     * @throws IOException if transmission fails
     */
    public void print(byte[] escPosBytes) throws IOException {
        if (!transport.isOpen()) {
            throw new IOException("Transport is not open. Call open() before printing.");
        }

        // TODO: validate that escPosBytes is not empty
        if (escPosBytes == null || escPosBytes.length == 0) {
            throw new IOException("ESC/POS byte array is empty.");
        }

        // TODO: optionally poll status before printing
        // byte[] statusResponse = transport.receive(1000);
        // checkPrinterReady(statusResponse);

        transport.send(escPosBytes);

        // TODO: optionally poll status after printing to confirm success
    }

    /**
     * Sends the ESC/POS initialize command (ESC @) to reset the printer state.
     *
     * @throws IOException if the transport write fails
     */
    public void initializePrinter() throws IOException {
        // ESC @ — Initialize printer
        byte[] initCmd = new byte[] { 0x1B, 0x40 };
        transport.send(initCmd);
    }

    /**
     * Sends a paper-cut command.
     * Uses partial cut (GS V 1) which is safer for most thermal printers.
     *
     * @throws IOException if the transport write fails
     */
    public void cutPaper() throws IOException {
        // GS V 1 — Partial cut
        byte[] cutCmd = new byte[] { 0x1D, 0x56, 0x01 };
        transport.send(cutCmd);
    }

    /**
     * Feeds n lines of blank paper (useful before cutting).
     *
     * @param lines Number of lines to feed
     * @throws IOException if the transport write fails
     */
    public void feedLines(int lines) throws IOException {
        // ESC d n — Print and feed n lines
        byte[] feedCmd = new byte[] { 0x1B, 0x64, (byte) lines };
        transport.send(feedCmd);
    }
}
