/**
 * AssetCard — list-row variant for an asset. Used in the "recent
 * assets" list and in search results.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDate } from '@/lib/format';
import type { Asset } from '@/types/api';

export function AssetCard({ asset, onPress }: { asset: Asset; onPress?: () => void }) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.iconWrap}>
        <Ionicons name="hardware-chip-outline" size={20} color="#0050B3" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.model} numberOfLines={1}>
          {asset.vendor} {asset.model}
        </Text>
        <Text style={styles.serial}>SN: {asset.serialNumber}</Text>
        {asset.location && <Text style={styles.location}>{asset.location}</Text>}
      </View>
      {asset.warranty && (
        <View style={styles.warrantyPill}>
          <Text style={styles.warrantyText}>保至 {formatDate(asset.warranty.end)}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E8E8E8',
    marginBottom: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#E6F4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  model: { fontSize: 14, fontWeight: '600', color: '#262626' },
  serial: { fontSize: 12, color: '#8C8C8C', marginTop: 2 },
  location: { fontSize: 12, color: '#8C8C8C', marginTop: 2 },
  warrantyPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#F6FFED',
    borderRadius: 8,
  },
  warrantyText: { fontSize: 10, color: '#52C41A', fontWeight: '600' },
});
