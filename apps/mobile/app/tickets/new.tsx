/**
 * Create-ticket form. Reached by the asset detail's "create ticket"
 * button (asset is pre-filled) or from a future "report issue" link.
 * For now this is a simple form — full incident details are filled
 * in by the dispatcher in the back office once the field engineer
 * submits.
 */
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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiPost } from '@/lib/api-client';
import { SeverityBadge } from '@/components/SeverityBadge';
import { PhotoUpload } from '@/components/PhotoUpload';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import type { Ticket, TicketSeverity } from '@logicalis/shared-types';

const SEVERITIES: TicketSeverity[] = ['P1', 'P2', 'P3', 'P4'];

interface CreateTicketPayload {
  title: string;
  description: string;
  severity: TicketSeverity;
  assetId?: string;
  photos: string[];
}

export default function NewTicketScreen() {
  const { assetId } = useLocalSearchParams<{ assetId?: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { isOnline } = useNetworkStatus();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<TicketSeverity>('P3');
  const [photos, setPhotos] = useState<string[]>([]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateTicketPayload) =>
      apiPost<Ticket>('/api/tickets', payload, { offlineQueue: true }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tickets', 'assigned-to-me'] });
      router.back();
    },
    onError: (err) => {
      Alert.alert('提交失败', err instanceof Error ? err.message : '未知错误');
    },
  });

  const canSubmit = title.trim().length > 0 && !createMutation.isPending;

  return (
    <>
      <Stack.Screen
        options={{
          title: '创建工单',
          headerStyle: { backgroundColor: '#0050B3' },
          headerTintColor: '#fff',
        }}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>主题 *</Text>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="简要描述问题"
          placeholderTextColor="#BFBFBF"
        />

        <Text style={styles.label}>详细描述</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          multiline
          value={description}
          onChangeText={setDescription}
          placeholder="故障现象、已尝试的操作、客户环境..."
          placeholderTextColor="#BFBFBF"
        />

        <Text style={styles.label}>严重程度</Text>
        <View style={styles.severityRow}>
          {SEVERITIES.map((s) => (
            <Pressable
              key={s}
              onPress={() => setSeverity(s)}
              style={[
                styles.severityChip,
                severity === s && styles.severityChipActive,
              ]}
            >
              <SeverityBadge severity={s} />
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>现场照片</Text>
        <PhotoUpload photos={photos} onPhotosChange={setPhotos} />

        {assetId && (
          <View style={styles.assetRef}>
            <Text style={styles.assetRefText}>关联设备 ID: {assetId}</Text>
          </View>
        )}

        <Pressable
          style={[styles.submit, !canSubmit && styles.submitDisabled]}
          onPress={() => createMutation.mutate({ title, description, severity, assetId, photos })}
          disabled={!canSubmit}
        >
          {createMutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {isOnline ? '提交工单' : '加入离线队列'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 48 },
  label: { fontSize: 13, color: '#666', marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    color: '#262626',
  },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  severityRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  severityChip: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  severityChipActive: { borderColor: '#0050B3' },
  assetRef: {
    padding: 12,
    backgroundColor: '#E6F4FF',
    borderRadius: 6,
  },
  assetRefText: { color: '#0050B3', fontSize: 13 },
  submit: {
    backgroundColor: '#0050B3',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitDisabled: { opacity: 0.5 },
  submitText: { color: '#FFFFFF', fontWeight: '600' },
});
