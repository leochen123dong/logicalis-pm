/**
 * Ticket detail screen. Shows full ticket metadata, related asset,
 * existing work logs, lets the engineer add a new log entry, attach
 * photos and resolve the ticket. All mutations go through the offline
 * queue when the device is offline.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiGet, apiPost } from '@/lib/api-client';
import { PhotoUpload } from '@/components/PhotoUpload';
import { SeverityBadge } from '@/components/SeverityBadge';
import { TicketStatusBadge } from '@/components/TicketStatusBadge';
import { LoadingView } from '@/components/LoadingView';
import { SignaturePad } from '@/components/SignaturePad';
import { formatDate, formatRelative } from '@/lib/format';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { Ticket } from '@logicalis/shared-types';
import type { WorkLog } from '@/types/api';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { isOnline } = useNetworkStatus();

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => apiGet<Ticket>(`/api/tickets/${id}`),
    enabled: Boolean(id),
  });

  const { data: workLogs = [] } = useQuery({
    queryKey: ['ticket', id, 'work-logs'],
    queryFn: () => apiGet<WorkLog[]>(`/api/tickets/${id}/work-logs`),
    enabled: Boolean(id),
  });

  const [photos, setPhotos] = useState<string[]>([]);
  const [resolution, setResolution] = useState('');
  const [signature, setSignature] = useState<string | null>(null);
  const [showSignature, setShowSignature] = useState(false);

  const resolveMutation = useMutation({
    mutationFn: (data: { resolution: string; photos: string[]; signature?: string }) =>
      apiPost(`/api/tickets/${id}/resolve`, data, { offlineQueue: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ticket', id] });
      qc.invalidateQueries({ queryKey: ['tickets', 'assigned-to-me'] });
      Alert.alert(isOnline ? '已解决' : '已加入离线队列', isOnline ? '工单已标记为已解决' : '恢复网络后将自动同步');
      router.back();
    },
    onError: (err) => {
      Alert.alert('提交失败', err instanceof Error ? err.message : '未知错误');
    },
  });

  const addLogMutation = useMutation({
    mutationFn: (data: { note: string; photos: string[] }) =>
      apiPost(`/api/tickets/${id}/work-logs`, data, { offlineQueue: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ticket', id, 'work-logs'] });
      setPhotos([]);
    },
  });

  if (isLoading || !ticket) return <LoadingView />;

  const canResolve = ticket.status !== 'resolved' && ticket.status !== 'closed';

  return (
    <>
      <Stack.Screen
        options={{
          title: ticket.code,
          headerStyle: { backgroundColor: '#0050B3' },
          headerTintColor: '#fff',
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View>
          <Text style={styles.subject}>{ticket.title}</Text>
          <View style={styles.metaRow}>
            <SeverityBadge severity={ticket.severity} />
            <TicketStatusBadge status={ticket.status} />
            <Text style={styles.metaText}>创建于 {formatDate(ticket.createdAt)}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>问题描述</Text>
          <Text style={styles.body}>{ticket.description ?? '— 无 —'}</Text>
        </View>

        {ticket.assetId && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>关联设备</Text>
            <Text style={styles.body}>设备 ID: {ticket.assetId}</Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/asset/[code]', params: { code: ticket.assetId ?? '' } })
              }
            >
              <Text style={styles.linkButtonText}>查看设备详情 →</Text>
            </Pressable>
          </View>
        )}

        {workLogs.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>工作记录 ({workLogs.length})</Text>
            {workLogs.map((log) => (
              <View key={log.id} style={styles.logRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.body}>{log.note}</Text>
                  <Text style={styles.metaText}>
                    {log.authorName} · {formatRelative(log.createdAt)}
                  </Text>
                </View>
                {log.photoCount > 0 && (
                  <View style={styles.photoBadge}>
                    <Ionicons name="image" size={14} color="#0050B3" />
                    <Text style={styles.photoBadgeText}>{log.photoCount}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>添加工作记录</Text>
          <TextInput
            style={styles.input}
            multiline
            value={resolution}
            onChangeText={setResolution}
            placeholder="例如：更换交换机第 24 口模块，测试通过..."
            placeholderTextColor="#BFBFBF"
          />
          <Text style={styles.label}>现场照片</Text>
          <PhotoUpload photos={photos} onPhotosChange={setPhotos} />
          <Pressable
            style={styles.secondaryButton}
            onPress={() => addLogMutation.mutate({ note: resolution, photos })}
            disabled={!resolution.trim() || addLogMutation.isPending}
          >
            {addLogMutation.isPending ? (
              <ActivityIndicator color="#0050B3" />
            ) : (
              <Text style={styles.secondaryButtonText}>保存记录</Text>
            )}
          </Pressable>
        </View>

        {canResolve && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>解决工单</Text>
            <Text style={styles.metaText}>
              解决后将通知客户并请其签收（{isOnline ? '在线' : '离线'}）
            </Text>
            {showSignature ? (
              <View style={{ marginTop: 12 }}>
                <SignaturePad onChange={setSignature} />
                <Pressable
                  style={styles.linkButton}
                  onPress={() => {
                    setShowSignature(false);
                    setSignature(null);
                  }}
                >
                  <Text style={styles.linkButtonText}>清除签名</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.secondaryButton}
                onPress={() => setShowSignature(true)}
              >
                <Ionicons name="create-outline" size={18} color="#0050B3" />
                <Text style={[styles.secondaryButtonText, { marginLeft: 6 }]}>客户签收</Text>
              </Pressable>
            )}
            <Pressable
              style={[styles.primaryButton, resolveMutation.isPending && styles.buttonDisabled]}
              onPress={() =>
                resolveMutation.mutate({ resolution, photos, signature: signature ?? undefined })
              }
              disabled={resolveMutation.isPending}
            >
              {resolveMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>标记为已解决</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  subject: { fontSize: 20, fontWeight: '600', color: '#262626' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  metaText: { fontSize: 12, color: '#8C8C8C' },
  card: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E8E8E8',
    gap: 8,
  },
  cardTitle: { fontWeight: '600', fontSize: 15, color: '#262626', marginBottom: 4 },
  body: { fontSize: 14, lineHeight: 20, color: '#262626' },
  label: { fontSize: 13, color: '#666', marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 6,
    padding: 10,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#262626',
  },
  primaryButton: {
    backgroundColor: '#0050B3',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  secondaryButton: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#0050B3',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: '#0050B3', fontWeight: '500' },
  linkButton: { paddingVertical: 8, alignItems: 'center' },
  linkButtonText: { color: '#0050B3' },
  buttonDisabled: { opacity: 0.6 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F0F0F0',
  },
  photoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#E6F4FF',
    borderRadius: 10,
  },
  photoBadgeText: { color: '#0050B3', fontSize: 12, fontWeight: '600' },
});
