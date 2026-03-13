import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { PrinterStatus } from '../../src/domain/models/PrinterStatus';
import { PrintResult } from '../../src/domain/models/PrintResult';

interface StatusViewProps {
  status: PrinterStatus;
  lastResult: PrintResult | null;
  error: string | null;
  eventLog: string[];
}

const STATUS_COLOUR: Record<PrinterStatus, string> = {
  [PrinterStatus.Idle]:         '#4CAF50',
  [PrinterStatus.Printing]:     '#FF9800',
  [PrinterStatus.Error]:        '#F44336',
  [PrinterStatus.Disconnected]: '#9E9E9E',
};

const STATUS_LABEL: Record<PrinterStatus, string> = {
  [PrinterStatus.Idle]:         'Idle',
  [PrinterStatus.Printing]:     'Printing…',
  [PrinterStatus.Error]:        'Error',
  [PrinterStatus.Disconnected]: 'Disconnected',
};

/**
 * StatusView — displays the current printer status, the last job result,
 * and a live scrollable event log.
 */
export const StatusView: React.FC<StatusViewProps> = ({
  status,
  lastResult,
  error,
  eventLog,
}) => {
  const dotColour = STATUS_COLOUR[status];
  const statusLabel = STATUS_LABEL[status];

  return (
    <View style={styles.container}>
      {/* Status indicator */}
      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: dotColour }]} />
        <Text style={[styles.statusText, { color: dotColour }]}>{statusLabel}</Text>
      </View>

      {/* Error banner */}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Last result */}
      {lastResult && (
        <View style={styles.resultBox}>
          <Text style={styles.resultTitle}>Last Result</Text>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Job ID:</Text>
            <Text style={styles.resultValue}>{lastResult.jobId}</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Success:</Text>
            <Text
              style={[
                styles.resultValue,
                { color: lastResult.success ? '#4CAF50' : '#F44336' },
              ]}
            >
              {lastResult.success ? 'Yes' : 'No'}
            </Text>
          </View>
          {lastResult.durationMs !== undefined && (
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Duration:</Text>
              <Text style={styles.resultValue}>{lastResult.durationMs}ms</Text>
            </View>
          )}
          {lastResult.pagesPrinted !== undefined && (
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Pages:</Text>
              <Text style={styles.resultValue}>{lastResult.pagesPrinted}</Text>
            </View>
          )}
          {lastResult.error && (
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Error:</Text>
              <Text style={[styles.resultValue, { color: '#F44336' }]}>
                {lastResult.error}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Event log */}
      <Text style={styles.logTitle}>Event Log</Text>
      <ScrollView style={styles.logScroll} nestedScrollEnabled>
        {eventLog.length === 0 ? (
          <Text style={styles.logEmpty}>No events yet.</Text>
        ) : (
          eventLog.map((line, i) => (
            <Text key={i} style={styles.logLine}>{line}</Text>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    backgroundColor: '#fafafa',
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: '#FFEBEE',
    borderRadius: 6,
    padding: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#F44336',
  },
  errorText: {
    color: '#C62828',
    fontSize: 13,
  },
  resultBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 6,
  },
  resultRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  resultLabel: {
    fontSize: 12,
    color: '#757575',
    width: 80,
  },
  resultValue: {
    fontSize: 12,
    color: '#212121',
    flex: 1,
  },
  logTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 4,
  },
  logScroll: {
    maxHeight: 180,
    backgroundColor: '#263238',
    borderRadius: 6,
    padding: 8,
  },
  logEmpty: {
    color: '#78909C',
    fontSize: 12,
    fontStyle: 'italic',
  },
  logLine: {
    color: '#B2DFDB',
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: 2,
  },
});
