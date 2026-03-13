import { NormalizedReceiptPayload } from '../models/receipt';
import { NormalizedLabelPayload } from '../models/label';

/**
 * Interface for rendering normalized payloads to device commands.
 */
export interface IReceiptRenderer {
  /**
   * Render receipt payload to ESC/POS byte commands.
   *
   * @param payload - Normalized receipt data
   * @returns ESC/POS command bytes
   */
  render(payload: NormalizedReceiptPayload): Buffer;

  /**
   * Check if this renderer supports the payload.
   */
  supports(payload: NormalizedReceiptPayload): boolean;
}

/**
 * Interface for rendering labels to device commands.
 */
export interface ILabelRenderer {
  /**
   * Render label payload to device commands.
   *
   * @param payload - Normalized label data
   * @returns Device command bytes
   */
  render(payload: NormalizedLabelPayload): Buffer;

  /**
   * Check if this renderer supports the payload.
   */
  supports(payload: NormalizedLabelPayload): boolean;
}

/**
 * Renderer factory for creating appropriate renderer based on device type.
 */
export interface IRendererFactory {
  /**
   * Create renderer for receipt printing.
   */
  createReceiptRenderer(): IReceiptRenderer;

  /**
   * Create renderer for label printing.
   */
  createLabelRenderer(): ILabelRenderer;
}
