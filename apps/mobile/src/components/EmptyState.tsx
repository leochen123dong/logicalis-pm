/**
 * Empty state — friendly placeholder for empty lists. Always pairs an
 * Ionicons icon with a title and an optional hint.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function EmptyState({
  title,
  hint,
  iconName = 'file-tray-outline',
}: {
  title: string;
  hint?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.container}>
      <Ionicons name={iconName} size={56} color="#BFBFBF" />
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 8,
  },
  title: { fontSize: 16, color: '#8C8C8C', marginTop: 12 },
  hint: { fontSize: 13, color: '#BFBFBF', textAlign: 'center' },
});
