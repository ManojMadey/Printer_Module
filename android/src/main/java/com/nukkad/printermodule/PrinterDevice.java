package com.nukkad.printermodule;

import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbManager;

/**
 * Represents a connected USB printer device.
 */
public class PrinterDevice {
  private final String deviceId;
  private final UsbDevice usbDevice;
  private UsbDeviceConnection connection;

  public PrinterDevice(String deviceId, UsbDevice usbDevice) {
    this.deviceId = deviceId;
    this.usbDevice = usbDevice;
  }

  public String getDeviceId() {
    return deviceId;
  }

  public UsbDevice getUsbDevice() {
    return usbDevice;
  }

  public UsbDeviceConnection getConnection() {
    return connection;
  }

  public void setConnection(UsbDeviceConnection connection) {
    this.connection = connection;
  }

  public void close() {
    if (connection != null) {
      connection.close();
      connection = null;
    }
  }
}
