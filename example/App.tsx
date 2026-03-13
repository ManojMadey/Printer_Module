import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { PrinterBridge, PrinterService, RetailReceiptMapper, DinoReceiptMapper } from '../src/index';
import { PrinterViewModel } from './viewmodels/PrinterViewModel';

export default function App() {
  const [viewModel] = useState(() => new PrinterViewModel());
  const [service, setService] = useState<PrinterService | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    initializeService();
  }, []);

  const initializeService = async () => {
    try {
      const bridge = PrinterBridge.getInstance();
      if (!PrinterBridge.isSupported()) {
        Alert.alert('Error', 'Printer module not supported on this platform');
        return;
      }
      const svc = await bridge.initialize();
      setService(svc);
      setIsReady(true);
    } catch (error) {
      Alert.alert('Initialization Error', String(error));
    }
  };

  const handleDiscoverPrinters = async () => {
    if (!service) return;
    try {
      const printers = await viewModel.discoverPrinters(service);
      Alert.alert('Discovery', `Found ${printers.length} printer(s)`);
    } catch (error) {
      Alert.alert('Error', String(error));
    }
  };

  const handlePrintRetailReceipt = async () => {
    if (!service) return;
    try {
      await viewModel.printRetailReceipt(service);
      Alert.alert('Success', 'Retail receipt printed');
    } catch (error) {
      Alert.alert('Error', String(error));
    }
  };

  const handlePrintDinoReceipt = async () => {
    if (!service) return;
    try {
      await viewModel.printDinoReceipt(service);
      Alert.alert('Success', 'Dino receipt printed');
    } catch (error) {
      Alert.alert('Error', String(error));
    }
  };

  if (!isReady) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Initializing Printer Module...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Nukkad Shops Printer Module</Text>
        <Text style={styles.subtitle}>Cross-Platform Receipt & Label Printing</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Printer Discovery</Text>
          <TouchableOpacity style={styles.button} onPress={handleDiscoverPrinters}>
            <Text style={styles.buttonText}>Discover Printers</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Retail POS</Text>
          <TouchableOpacity style={styles.button} onPress={handlePrintRetailReceipt}>
            <Text style={styles.buttonText}>Print Sample Receipt</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dino POS</Text>
          <TouchableOpacity style={styles.button} onPress={handlePrintDinoReceipt}>
            <Text style={styles.buttonText}>Print Sample Receipt</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.infoText}>
            This demo proves Retail POS and Dino POS can both use the same shared printer module through mappers.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 24 },
  section: { marginBottom: 24, backgroundColor: '#fff', borderRadius: 8, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#333' },
  button: { backgroundColor: '#007AFF', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 6, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  infoSection: { backgroundColor: '#E8F4F8', borderLeftWidth: 4, borderLeftColor: '#007AFF', padding: 12, borderRadius: 4 },
  infoText: { fontSize: 12, color: '#333', lineHeight: 18 },
});
