/**
 * Top-of-screen banner that appears when the device is offline. Uses
 * the global `useNetworkStore` so it re-renders instantly when the
 * connectivity changes. Renders nothing when online.
 */
import { StyleSheet, Text, View } from 'react-native';
import { useNetworkStore } from '@/stores/network-store';

export function OfflineIndicator() {
  const isOnline = useNetworkStore((s) => s.isOnline);
  if (isOnline) return null;
  return (
    <View style={styles.banner}>
      <View style={styles.dot} />
      <Text style={styles.text}>离线模式 · 操作将在恢复网络后同步</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAAD14',
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  text: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
});
