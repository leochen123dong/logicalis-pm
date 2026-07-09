/**
 * Severity badge for tickets. P1 is the most critical (red), P4 the
 * least (grey).
 */
import { StyleSheet, Text, View } from 'react-native';
import type { TicketSeverity } from '@logicalis/shared-types';

const SEVERITY_STYLES: Record<TicketSeverity, { bg: string; fg: string; label: string }> = {
  P1: { bg: '#FF4D4F', fg: '#FFFFFF', label: 'P1 紧急' },
  P2: { bg: '#FA8C16', fg: '#FFFFFF', label: 'P2 高' },
  P3: { bg: '#FAAD14', fg: '#FFFFFF', label: 'P3 中' },
  P4: { bg: '#8C8C8C', fg: '#FFFFFF', label: 'P4 低' },
};

export function SeverityBadge({ severity }: { severity: TicketSeverity }) {
  const s = SEVERITY_STYLES[severity];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 11, fontWeight: '700' },
});
