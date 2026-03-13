package com.nukkad.printermodule.adapter;

import com.nukkad.printermodule.transport.ITransport;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * LabelPrinterAdapter — Android adapter for ZPL-based label printers.
 *
 * Receives a ZPL command string (produced by AndroidLabelRenderer on the
 * TypeScript side) and sends it to the printer via an ITransport.
 *
 * ZPL commands are ASCII text and do not require binary encoding.
 * The ZPL string is passed across the RN bridge as a plain string.
 *
 * TODO (Android label track):
 *  1. Accept ZPL string from RN bridge
 *  2. Encode to UTF-8 bytes (printers with ^CI27 support UTF-8)
 *  3. Send via transport
 *  4. Handle vendor-specific status polling (Zebra SGD commands)
 */
public class LabelPrinterAdapter {

    private final ITransport transport;

    public LabelPrinterAdapter(ITransport transport) {
        this.transport = transport;
    }

    /**
     * Prints a ZPL label by sending the command string to the printer.
     *
     * @param zplString  Complete ZPL label program (^XA...^XZ block)
     * @throws IOException if the transport write fails
     */
    public void printZpl(String zplString) throws IOException {
        if (!transport.isOpen()) {
            throw new IOException("Transport is not open. Call open() before printing.");
        }
        if (zplString == null || zplString.isEmpty()) {
            throw new IOException("ZPL string must not be empty.");
        }

        byte[] zplBytes = zplString.getBytes(StandardCharsets.UTF_8);
        transport.send(zplBytes);
    }

    /**
     * Sends a ZPL host status query (˜HS) and returns the raw response.
     * Used to detect paper-out, head-open, or ribbon-out conditions.
     *
     * @param timeoutMs  Timeout to wait for response
     * @return           Raw status bytes from the printer
     * @throws IOException if the query fails
     */
    public byte[] queryStatus(int timeoutMs) throws IOException {
        if (!transport.isOpen()) {
            return new byte[0];
        }

        // ZPL Host Status Query: ~HS
        byte[] statusQuery = "~HS\n".getBytes(StandardCharsets.US_ASCII);
        transport.send(statusQuery);
        return transport.receive(timeoutMs);
    }

    /**
     * Sends a ZPL calibration command (^XA^JU^XZ).
     * Useful after loading new label stock to re-detect label gaps.
     *
     * @throws IOException if the transport write fails
     */
    public void calibrate() throws IOException {
        String calibrateZpl = "^XA\n^JU\n^XZ\n";
        printZpl(calibrateZpl);
    }
}
