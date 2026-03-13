/**
 * Transport mechanism used to communicate with a printer.
 */
export enum TransportType {
  USB = 'usb',
  BLUETOOTH = 'bluetooth',
  WIFI = 'wifi'
}

/**
 * Features supported by a transport layer.
 */
export interface ITransport {
  type: TransportType;
  send(data: Buffer, timeout?: number): Promise<void>;
  receive(timeout?: number): Promise<Buffer>;
  isAvailable(): Promise<boolean>;
  dispose(): Promise<void>;
}
