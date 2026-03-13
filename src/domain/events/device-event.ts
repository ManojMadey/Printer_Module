import { PrinterDevice } from '../models/printer';

/**
 * Types of events that can be emitted for printer devices.
 */
export enum DeviceEventType {
  /** New printer detected */
  DEVICE_FOUND = 'device_found',

  /** Printer disconnected / no longer available */
  DEVICE_LOST = 'device_lost',

  /** Connection established to printer */
  DEVICE_CONNECTED = 'device_connected',

  /** Connection lost from printer */
  DEVICE_DISCONNECTED = 'device_disconnected',

  /** Status of printer changed (online/offline, paper, cover, etc.) */
  DEVICE_STATUS_CHANGED = 'device_status_changed',

  /** Printer capabilities changed or updated */
  CAPABILITIES_UPDATED = 'capabilities_updated'
}

/**
 * Event emitted when printer state changes.
 */
export interface DeviceEvent {
  type: DeviceEventType;
  device: PrinterDevice;
  previousDevice?: PrinterDevice;
  timestamp: Date;
}

/**
 * Create a device event.
 */
export function createDeviceEvent(
  type: DeviceEventType,
  device: PrinterDevice,
  previousDevice?: PrinterDevice
): DeviceEvent {
  return {
    type,
    device,
    previousDevice,
    timestamp: new Date()
  };
}
