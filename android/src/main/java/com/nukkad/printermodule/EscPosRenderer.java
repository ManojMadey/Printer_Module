package com.nukkad.printermodule;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

/**
 * ESC/POS renderer for thermal receipt printers.
 * Converts normalized receipt JSON to ESC/POS byte commands.
 */
public class EscPosRenderer {
  // ESC/POS command bytes
  private static final byte[] INIT = {27, 64};
  private static final byte[] ALIGN_LEFT = {27, 97, 0};
  private static final byte[] ALIGN_CENTER = {27, 97, 1};
  private static final byte[] ALIGN_RIGHT = {27, 97, 2};
  private static final byte[] BOLD_ON = {27, 69, 1};
  private static final byte[] BOLD_OFF = {27, 69, 0};
  private static final byte[] FONT_SMALL = {27, 33, 0};
  private static final byte[] FONT_NORMAL = {27, 33, 1};
  private static final byte[] FONT_LARGE = {27, 33, 3};
  private static final byte[] CUT_PAPER = {29, 86, 0};
  private static final byte[] LINEFEED = {10};
  private static final byte[] DOUBLE_LINEFEED = {10, 10};

  public byte[] renderReceipt(JSONObject payload) throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();

    // Initialize printer
    out.write(INIT);
    out.write(LINEFEED);

    // Header
    if (payload.has("header")) {
      renderHeader(payload.getJSONObject("header"), out);
    }

    // Items
    if (payload.has("items")) {
      renderItems(payload.getJSONArray("items"), out);
    }

    // Totals
    if (payload.has("totals")) {
      renderTotals(payload.getJSONObject("totals"), out);
    }

    // Footer
    if (payload.has("footer")) {
      renderFooter(payload.getJSONObject("footer"), out);
    }

    // Cut paper
    out.write(CUT_PAPER);
    out.write(LINEFEED);

    return out.toByteArray();
  }

  private void renderHeader(JSONObject header, ByteArrayOutputStream out) throws Exception {
    out.write(ALIGN_CENTER);
    if (header.has("storeName")) {
      out.write(FONT_LARGE);
      out.write(BOLD_ON);
      out.write(header.getString("storeName").getBytes());
      out.write(BOLD_OFF);
      out.write(FONT_NORMAL);
      out.write(LINEFEED);
    }
    if (header.has("storeAddress")) {
      out.write(FONT_SMALL);
      out.write(header.getString("storeAddress").getBytes());
      out.write(LINEFEED);
    }
    out.write("-".repeat(48).getBytes());
    out.write(LINEFEED);
  }

  private void renderItems(org.json.JSONArray items, ByteArrayOutputStream out) throws Exception {
    out.write(ALIGN_LEFT);
    for (int i = 0; i < items.length(); i++) {
      JSONObject item = items.getJSONObject(i);
      String line = String.format("%-30s %3.0f %7.2f",
          item.getString("name").substring(0, Math.min(30, item.getString("name").length())),
          item.getDouble("quantity"),
          item.getDouble("totalPrice"));
      out.write(line.getBytes());
      out.write(LINEFEED);
    }
    out.write("-".repeat(48).getBytes());
    out.write(LINEFEED);
  }

  private void renderTotals(JSONObject totals, ByteArrayOutputStream out) throws Exception {
    out.write(ALIGN_RIGHT);
    out.write(String.format("Subtotal: %8.2f", totals.getDouble("subtotal")).getBytes());
    out.write(LINEFEED);
    if (totals.has("taxes")) {
      out.write(String.format("Tax:      %8.2f", totals.getDouble("taxes")).getBytes());
      out.write(LINEFEED);
    }
    out.write(BOLD_ON);
    out.write(FONT_LARGE);
    out.write(String.format("Total:    %8.2f", totals.getDouble("grandTotal")).getBytes());
    out.write(BOLD_OFF);
    out.write(FONT_NORMAL);
    out.write(LINEFEED);
  }

  private void renderFooter(JSONObject footer, ByteArrayOutputStream out) throws Exception {
    out.write(ALIGN_CENTER);
    out.write("-".repeat(48).getBytes());
    out.write(LINEFEED);
    if (footer.has("thankYouMessage")) {
      out.write(footer.getString("thankYouMessage").getBytes());
      out.write(LINEFEED);
    }
    out.write(DOUBLE_LINEFEED);
  }
}
