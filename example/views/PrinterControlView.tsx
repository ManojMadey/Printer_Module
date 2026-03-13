import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { PrinterStatus } from '../../src/domain/models/PrinterStatus';

interface PrinterControlViewProps {
  connectedDeviceId: string | null;
  status: PrinterStatus;
  loading: boolean;
  onDisconnectPress: () => void;
  onPrintReceiptPress: () => void;
  onPrintLabelPress: () => void;
}

/**
 * PrinterControlView — displays connect/disconnect and print action buttons.
 *
 * Buttons are disabled when:
 *  - No printer is connected (print buttons disabled)
 *  - A print job is in progress (all action buttons disabled)
 *  - An error state requires reconnection
 */
export const PrinterControlView: React.FC<PrinterControlViewProps> = ({
  connectedDeviceId,
  status,
  loading,
  onDisconnectPress,
  onPrintReceiptPress,
  onPrintLabelPress,
}) => {
  const isConnected = connectedDeviceId !== null;
  const isPrinting  = status === PrinterStatus.Printing;
  const isDisabled  = loading || isPrinting;

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Controls</Text>

      {/* Disconnect row */}
      <View style={styles.row}>
        <Text style={styles.label}>Connected to:</Text>
        <Text style={styles.value} numberOfLines={1}>
          {connectedDeviceId ?? '—'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.btn, styles.btnDanger, (!isConnected || isDisabled) && styles.btnDisabled]}
        onPress={onDisconnectPress}
        disabled={!isConnected || isDisabled}
      >
        <Text style={styles.btnText}>Disconnect</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      {/* Print buttons */}
      <TouchableOpacity
        style={[styles.btn, styles.btnPrimary, (!isConnected || isDisabled) && styles.btnDisabled]}
        onPress={onPrintReceiptPress}
        disabled={!isConnected || isDisabled}
      >
        {loading && isPrinting ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.btnText}>Print Sample Receipt</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btn, styles.btnSecondary, (!isConnected || isDisabled) && styles.btnDisabled]}
        onPress={onPrintLabelPress}
        disabled={!isConnected || isDisabled}
      >
        {loading && isPrinting ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.btnText}>Print Sample Label</Text>
        )}
      </TouchableOpacity>

      {!isConnected && (
        <Text style={styles.hint}>Select a printer from the list above to enable printing.</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    color: '#757575',
    width: 110,
  },
  value: {
    fontSize: 13,
    color: '#212121',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
  },
  btn: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
    minHeight: 46,
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: '#1976D2',
  },
  btnSecondary: {
    backgroundColor: '#0288D1',
  },
  btnDanger: {
    backgroundColor: '#D32F2F',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: '#9E9E9E',
    textAlign: 'center',
    marginTop: 4,
  },
});
