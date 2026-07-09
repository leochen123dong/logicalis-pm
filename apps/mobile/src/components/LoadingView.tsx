/**
 * Centered loading spinner with a subtle label. Use as the placeholder
 * for screens that are still fetching their first batch of data.
 */
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export function LoadingView({ label = '加载中…' }: { label?: string }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#0050B3" />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5',
    gap: 12,
  },
  label: { color: '#8C8C8C', fontSize: 14 },
});
