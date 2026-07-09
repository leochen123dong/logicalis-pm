/**
 * TicketCard — compact row showing a ticket's severity, code, title,
 * customer name, SLA status. Used in the tickets list and the asset
 * detail "related tickets" section.
 */
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TicketStatusBadge } from './TicketStatusBadge';
import { SeverityBadge } from './SeverityBadge';
import { formatRelative } from '@/lib/format';
import type { Ticket } from '@logicalis/shared-types';

export function TicketCard({ ticket }: { ticket: Ticket }) {
  const isOverdue =
    ticket.slaBreached ||
    (ticket.firstResponseAt === undefined &&
      new Date(ticket.createdAt).getTime() < Date.now() - 60 * 60 * 1000);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.code}>{ticket.code}</Text>
        <SeverityBadge severity={ticket.severity} />
        <TicketStatusBadge status={ticket.status} />
      </View>
      <Text style={styles.title} numberOfLines={2}>
        {ticket.title}
      </Text>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={12} color="#8C8C8C" />
          <Text style={styles.metaText}>{formatRelative(ticket.createdAt)}</Text>
        </View>
        {isOverdue && (
          <View style={styles.overdueChip}>
            <Ionicons name="alert-circle" size={12} color="#FF4D4F" />
            <Text style={styles.overdueText}>SLA 风险</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E8E8E8',
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  code: { fontSize: 12, color: '#0050B3', fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '500', color: '#262626' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: '#8C8C8C' },
  overdueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#FFF1F0',
    borderRadius: 8,
  },
  overdueText: { fontSize: 11, color: '#FF4D4F', fontWeight: '600' },
});
