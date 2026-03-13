import { NormalizedLabelPayload } from '@domain/index';
import { DinoLabelData } from './dino-models';

export class DinoLabelMapper {
  map(item: DinoLabelData): NormalizedLabelPayload {
    const additionalInfo = new Map<string, string>();
    additionalInfo.set('Price', `₹${item.price.toFixed(2)}`);
    if (item.category) {
      additionalInfo.set('Category', item.category);
    }

    return {
      barcode: item.barcode ?? item.itemId,
      barcodeType: 'code128',
      mrp: item.price,
      productName: item.itemName,
      additionalInfo,
      extensions: {
        metadata: { itemId: item.itemId, category: item.category },
      },
    };
  }
}
