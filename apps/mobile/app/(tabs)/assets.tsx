/**
 * Assets tab — barcode / QR scanner. Tapping a scanned code navigates
 * to the asset detail. Engineers typically scan the asset's barcode
 * (code128, EAN13, QR) to pull up the warranty, contract, recent
 * tickets and SLA.
 */
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AssetCard } from '@/components/AssetCard';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { Asset } from '@/types/api';

export default function AssetsScreen() {
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannedCode, setScannedCode] = useState<string | null>(null);

  const { data: recent = [] } = useQuery({
    queryKey: ['assets', 'recent'],
    queryFn: () => apiGet<Asset[]>('/api/assets?recent=1&limit=20'),
  });

  const handleScan = (code: string) => {
    if (scannedCode === code) return;
    setScannerOpen(false);
    setScannedCode(code);
    router.push({ pathname: '/asset/[code]', params: { code } });
  };

  return (
    <View style={styles.container}>
      <Pressable style={styles.scanButton} onPress={() => setScannerOpen(true)}>
        <Ionicons name="qr-code" size={28} color="#FFFFFF" />
        <Text style={styles.scanButtonText}>扫描资产条码</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>最近访问的资产</Text>
      {recent.map((a) => (
        <AssetCard key={a.id} asset={a} onPress={() => router.push({ pathname: '/asset/[code]', params: { code: a.code } })} />
      ))}

      <Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}>
        <BarcodeScanner onScan={handleScan} paused={!scannerOpen} />
        <Pressable style={styles.closeButton} onPress={() => setScannerOpen(false)}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#F5F5F5' },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#0050B3',
    paddingVertical: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  scanButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '600' },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8C8C8C',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  closeButton: {
    position: 'absolute',
    top: 48,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
