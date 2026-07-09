/**
 * Asset detail (modal-style stack screen). Opened by the scanner when
 * a barcode is recognised. Shows device metadata, contract / warranty
 * info and a button to file a new ticket against this asset.
 */
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiGet } from '@/lib/api-client';
import { LoadingView } from '@/components/LoadingView';
import { formatDate } from '@/lib/format';
import type { Asset } from '@/types/api';

export default function AssetDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();

  const { data: asset, isLoading, error } = useQuery({
    queryKey: ['asset', 'by-code', code],
    queryFn: () => apiGet<Asset>(`/api/assets/by-code/${encodeURIComponent(code ?? '')}`),
    enabled: Boolean(code),
    retry: 1,
  });

  if (isLoading) return <LoadingView />;

  if (error || !asset) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: '资产未找到' }} />
        <Ionicons name="alert-circle-outline" size={48} color="#FAAD14" />
        <Text style={styles.emptyTitle}>未找到资产 {code}</Text>
        <Text style={styles.emptyHint}>请确认条码正确，或手动搜索</Text>
        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>返回</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: asset.serialNumber,
          headerStyle: { backgroundColor: '#0050B3' },
          headerTintColor: '#fff',
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.model}>
            {asset.vendor} {asset.model}
          </Text>
          <Text style={styles.serial}>SN: {asset.serialNumber}</Text>
        </View>

        <View style={styles.card}>
          <Row label="资产编号" value={asset.code} />
          {asset.category && <Row label="类别" value={asset.category} />}
          {asset.status && <Row label="状态" value={asset.status} />}
          {asset.location && <Row label="位置" value={asset.location} />}
        </View>

        {asset.warranty && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>保修信息</Text>
            <Row label="级别" value={asset.warranty.level} />
            <Row label="起止" value={`${formatDate(asset.warranty.start)} ~ ${formatDate(asset.warranty.end)}`} />
            {asset.warranty.provider && <Row label="服务商" value={asset.warranty.provider} />}
          </View>
        )}

        <Pressable
          style={styles.primaryButton}
          onPress={() =>
            router.push({ pathname: '/tickets/new', params: { assetId: asset.id } })
          }
        >
          <Ionicons name="add-circle" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>为此设备创建工单</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginTop: 8 },
  emptyHint: { color: '#8C8C8C', textAlign: 'center' },
  button: { backgroundColor: '#0050B3', padding: 12, borderRadius: 8, marginTop: 12 },
  buttonText: { color: '#FFFFFF', fontWeight: '600' },
  hero: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  model: { fontSize: 18, fontWeight: '600' },
  serial: { color: '#8C8C8C', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cardTitle: { fontWeight: '600', paddingVertical: 8 },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F0F0F0',
  },
  rowLabel: { width: 90, color: '#8C8C8C' },
  rowValue: { flex: 1, color: '#262626' },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0050B3',
    padding: 14,
    borderRadius: 8,
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '600' },
});
