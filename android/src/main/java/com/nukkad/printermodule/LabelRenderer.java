package com.nukkad.printermodule;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;

/**
 * Label renderer for thermal label printers (ESC/POS).
 * Renders barcode and label data to device commands.
 */
public class LabelRenderer {

  public byte[] renderLabel(JSONObject payload) throws Exception {
    ByteArrayOutputStream out = new ByteArrayOutputStream();

    // Initialize
    out.write(new byte[]{27, 64});

    // Barcode
    if (payload.has("barcode")) {
      String barcode = payload.getString("barcode");
      String type = payload.optString("barcodeType", "code128");

      // ESC/POS barcode commands (simplified)
      byte[] cmd = {29, 107};  // Select barcode type
      out.write(cmd);
      out.write(4);  // Code128
      out.write(barcode.length());
      out.write(barcode.getBytes());
      out.write(10);  // Linefeed
    }

    // Product name
    if (payload.has("productName")) {
      out.write(new byte[]{27, 97, 1});  // Center align
      out.write(payload.getString("productName").getBytes());
      out.write(10);
    }

    // MRP
    if (payload.has("mrp")) {
      double mrp = payload.getDouble("mrp");
      String price = String.format("₹%.2f", mrp);
      out.write(new byte[]{27, 97, 1});  // Center align
      out.write(price.getBytes());
      out.write(10);
    }

    // Additional info
    if (payload.has("additionalInfo")) {
      JSONObject info = payload.getJSONObject("additionalInfo");
      for (String key : info.keySet()) {
        String line = String.format("%s: %s", key, info.getString(key));
        out.write(line.getBytes());
        out.write(10);
      }
    }

    // Cut
    out.write(new byte[]{29, 86, 0});

    return out.toByteArray();
  }
}
