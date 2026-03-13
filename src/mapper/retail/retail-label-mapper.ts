import { NormalizedLabelPayload } from '@domain/index';
import { RetailLabelData } from './retail-models';

/**
 * Maps Retail POS item data into a NormalizedLabelPayload.
 */
export class RetailLabelMapper {
  map(item: RetailLabelData): NormalizedLabelPayload {
    const additionalInfo = new Map<string, string>();
    if (item.sellingPrice !== undefined) {
      additionalInfo.set('Price', `₹${item.sellingPrice.toFixed(2)}`);
    }
    if (item.batchNumber) {
      additionalInfo.set('Batch', item.batchNumber);
    }
    if (item.expiryDate) {
      additionalInfo.set('Exp', item.expiryDate.toLocaleDateString());
    }
    if (item.hsnCode) {
      additionalInfo.set('HSN', item.hsnCode);
    }

    return {
      barcode: item.barcode ?? item.itemCode,
      barcodeType: item.barcodeType ?? 'code128',
      mrp: item.mrp,
      productName: item.itemName,
      additionalInfo,
      extensions: {
        retailData: {
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
          hsnCode: item.hsnCode,
        },
      },
    };
  }
}
