/**
 * Status pill for a ticket. Maps the 9 backend statuses to short
 * Chinese labels and a colour.
 */
import { StyleSheet, Text, View } from 'react-native';
import type { TicketStatus } from '@logicalis/shared-types';

const STATUS_LABELS: Record<TicketStatus, { label: string; color: string; bg: string }> = {
  new: { label: '新建', color: '#0050B3', bg: '#E6F4FF' },
  triaged: { label: '已分诊', color: '#722ED1', bg: '#F9F0FF' },
  assigned: { label: '已分配', color: '#0050B3', bg: '#E6F4FF' },
  in_progress: { label: '处理中', color: '#FA8C16', bg: '#FFF7E6' },
  waiting_customer: { label: '待客户', color: '#8C8C8C', bg: '#F5F5F5' },
  waiting_vendor: { label: '待厂商', color: '#8C8C8C', bg: '#F5F5F5' },
  resolved: { label: '已解决', color: '#52C41A', bg: '#F6FFED' },
  closed: { label: '已关闭', color: '#262626', bg: '#F0F0F0' },
  cancelled: { label: '已取消', color: '#FF4D4F', bg: '#FFF1F0' },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const cfg = STATUS_LABELS[status] ?? STATUS_LABELS.new;
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  text: { fontSize: 11, fontWeight: '600' },
});
