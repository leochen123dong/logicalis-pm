/**
 * Tickets tab — the home screen for a field engineer. Lists every
 * ticket currently assigned to the signed-in user, sorted by severity
 * and SLA risk. Pull-to-refresh re-fetches from the API; if offline,
 * the local SQLite cache is shown with a small stale indicator.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native';
import { TicketCard } from '@/components/TicketCard';
import { LoadingView } from '@/components/LoadingView';
import { EmptyState } from '@/components/EmptyState';
import { apiGet } from '@/lib/api-client';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { Ticket, TicketSeverity } from '@logicalis/shared-types';

const SEVERITY_FILTERS: Array<{ key: 'all' | TicketSeverity; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'P1', label: 'P1' },
  { key: 'P2', label: 'P2' },
  { key: 'P3', label: 'P3' },
  { key: 'P4', label: 'P4' },
];

export default function TicketsScreen() {
  const { isOnline } = useNetworkStatus();
  const [severityFilter, setSeverityFilter] = useState<'all' | TicketSeverity>('all');

  const { data: tickets = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['tickets', 'assigned-to-me'],
    queryFn: () => apiGet<Ticket[]>('/api/tickets?assigned=me'),
    // Show the cached value immediately while refetching in the background.
    placeholderData: (prev) => prev,
  });

  const filtered = useMemo(() => {
    if (severityFilter === 'all') return tickets;
    return tickets.filter((t) => t.severity === severityFilter);
  }, [tickets, severityFilter]);

  if (isLoading) return <LoadingView />;
  if (filtered.length === 0) {
    return (
      <EmptyState
        title="暂无工单"
        hint={isOnline ? '新工单会出现在这里' : '离线模式 — 恢复网络后刷新'}
        iconName="clipboard-outline"
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.filterRow}>
        {SEVERITY_FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setSeverityFilter(f.key)}
            style={[styles.chip, severityFilter === f.key && styles.chipActive]}
          >
            <Text style={[styles.chipText, severityFilter === f.key && styles.chipTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => (
          <Link href={{ pathname: '/(tabs)/tickets/[id]', params: { id: item.id } }} asChild>
            <Pressable>
              <TicketCard ticket={item} />
            </Pressable>
          </Link>
        )}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor="#0050B3"
          />
        }
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F5F5' },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E8E8E8',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F0F0F0',
  },
  chipActive: { backgroundColor: '#0050B3' },
  chipText: { fontSize: 13, color: '#595959' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '600' },
  list: { padding: 16 },
});
