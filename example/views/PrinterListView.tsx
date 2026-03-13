import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { PrinterDevice } from '../../src/domain/models/PrinterDevice';
import { TransportType } from '../../src/domain/models/TransportType';

interface PrinterListViewProps {
  printers: PrinterDevice[];
  connectedDeviceId: string | null;
  loading: boolean;
  onConnectPress: (deviceId: string) => void;
  onDiscoverPress: () => void;
}

const TRANSPORT_ICON: Record<TransportType, string> = {
  [TransportType.USB]:       'USB',
  [TransportType.Bluetooth]: 'BT',
  [TransportType.WiFi]:      'WiFi',
  [TransportType.Mock]:      'MOCK',
};

/**
 * PrinterListView — renders the list of discovered printers.
 *
 * Each row shows the printer name, transport type, paper width,
 * and a "Connect" button. The currently connected device is highlighted.
 */
export const PrinterListView: React.FC<PrinterListViewProps> = ({
  printers,
  connectedDeviceId,
  loading,
  onConnectPress,
  onDiscoverPress,
}) => {
  const renderItem = ({ item }: { item: PrinterDevice }) => {
    const isConnected = item.id === connectedDeviceId;
    return (
      <View style={[styles.row, isConnected && styles.rowConnected]}>
        <View style={styles.rowInfo}>
          <Text style={styles.deviceName}>{item.name}</Text>
          <Text style={styles.deviceMeta}>
            {TRANSPORT_ICON[item.transport]}
            {item.capabilities.paperWidthMm ? `  •  ${item.capabilities.paperWidthMm}mm` : ''}
            {item.address ? `  •  ${item.address}` : ''}
          </Text>
          <View style={styles.capBadges}>
            {item.capabilities.canPrintReceipt && (
              <Text style={styles.capBadge}>Receipt</Text>
            )}
            {item.capabilities.canPrintLabel && (
              <Text style={styles.capBadge}>Label</Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          style={[styles.connectBtn, isConnected && styles.connectBtnActive]}
          onPress={() => onConnectPress(item.id)}
          disabled={isConnected}
        >
          <Text style={styles.connectBtnText}>
            {isConnected ? 'Connected' : 'Connect'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>Printers</Text>
        <TouchableOpacity style={styles.scanBtn} onPress={onDiscoverPress} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.scanBtnText}>Scan</Text>
          )}
        </TouchableOpacity>
      </View>

      {printers.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No printers found. Tap Scan to search.</Text>
        </View>
      ) : (
        <FlatList
          data={printers}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
  },
  scanBtn: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 64,
    alignItems: 'center',
  },
  scanBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
  },
  rowConnected: {
    backgroundColor: '#E8F5E9',
  },
  rowInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '500',
    color: '#212121',
  },
  deviceMeta: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  capBadges: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 6,
  },
  capBadge: {
    fontSize: 11,
    color: '#1976D2',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  connectBtn: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 12,
  },
  connectBtnActive: {
    backgroundColor: '#4CAF50',
  },
  connectBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '500',
  },
  separator: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginLeft: 16,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    color: '#9E9E9E',
    fontSize: 14,
    textAlign: 'center',
  },
});
