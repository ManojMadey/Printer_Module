import { TransportType } from './transport';
import { PrinterCapability } from './capability';
import { PrinterStatus } from './status';

/**
 * Represents a connected or discovered printer device.
 * Uniquely identified by ID; contains capabilities and current status.
 */
export interface PrinterDevice {
  /** Unique device identifier (e.g., usb-device-123456) */
  id: string;

  /** Human-readable device name */
  name: string;

  /** USB vendor ID */
  vendorId: number;

  /** USB product ID (null for non-USB transports) */
  productId?: number;

  /** Physical transport mechanism */
  transport: TransportType;

  /** Printer capabilities and features */
  capabilities: PrinterCapability;

  /** Current device status */
  status: PrinterStatus;

  /** Connection state */
  isConnected: boolean;

  /** Last successful connection timestamp */
  lastConnectedAt?: Date;

  /** Device model information */
  model?: string;

  /** Device manufacturer */
  manufacturer?: string;

  /** Raw device metadata (platform-specific) */
  metadata?: Record<string, unknown>;
}

/**
 * Builder pattern for PrinterDevice.
 * Useful for testing and construction.
 */
export class PrinterDeviceBuilder {
  private device: Partial<PrinterDevice> = {};

  setId(id: string): this {
    this.device.id = id;
    return this;
  }

  setName(name: string): this {
    this.device.name = name;
    return this;
  }

  setVendorId(vendorId: number): this {
    this.device.vendorId = vendorId;
    return this;
  }

  setProductId(productId: number): this {
    this.device.productId = productId;
    return this;
  }

  setTransport(transport: TransportType): this {
    this.device.transport = transport;
    return this;
  }

  setCapabilities(capabilities: PrinterCapability): this {
    this.device.capabilities = capabilities;
    return this;
  }

  setStatus(status: PrinterStatus): this {
    this.device.status = status;
    return this;
  }

  setConnected(isConnected: boolean): this {
    this.device.isConnected = isConnected;
    if (isConnected) {
      this.device.lastConnectedAt = new Date();
    }
    return this;
  }

  setModel(model: string): this {
    this.device.model = model;
    return this;
  }

  setManufacturer(manufacturer: string): this {
    this.device.manufacturer = manufacturer;
    return this;
  }

  setMetadata(metadata: Record<string, unknown>): this {
    this.device.metadata = metadata;
    return this;
  }

  build(): PrinterDevice {
    if (!this.device.id) throw new Error('Device ID is required');
    if (!this.device.name) throw new Error('Device name is required');
    if (!this.device.vendorId) throw new Error('Vendor ID is required');
    if (!this.device.transport) throw new Error('Transport type is required');
    if (!this.device.capabilities) throw new Error('Capabilities are required');
    if (!this.device.status) throw new Error('Status is required');

    return {
      id: this.device.id,
      name: this.device.name,
      vendorId: this.device.vendorId,
      productId: this.device.productId,
      transport: this.device.transport,
      capabilities: this.device.capabilities,
      status: this.device.status,
      isConnected: this.device.isConnected ?? false,
      lastConnectedAt: this.device.lastConnectedAt,
      model: this.device.model,
      manufacturer: this.device.manufacturer,
      metadata: this.device.metadata
    };
  }
}
