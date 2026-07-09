/**
 * Profile tab — user info, preferences, sync status and a Sign Out
 * button. Also surfaces the offline queue length so the engineer knows
 * whether anything is pending upload.
 */
import { useUser, useClerk } from '@clerk/clerk-expo';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/auth-store';
import { useOfflineQueueActions } from '@/hooks/useOfflineQueue';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

export default function ProfileScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const qc = useQueryClient();
  const { isOnline, type } = useNetworkStatus();
  const queueLength = useOfflineQueueActions().pendingCount;
  const cachedProfile = useAuthStore((s) => s.profile);

  const handleSignOut = async () => {
    Alert.alert('退出登录', '确定要退出当前账号吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          qc.clear();
          router.replace('/(auth)/sign-in');
        },
      },
    ]);
  };

  const displayName =
    user?.fullName ?? user?.firstName ?? cachedProfile?.fullName ?? '现场工程师';
  const email = user?.primaryEmailAddress?.emailAddress ?? cachedProfile?.email ?? '—';
  const role = cachedProfile?.role ?? 'engineer';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={36} color="#0050B3" />
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.email}>{email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{role}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>同步状态</Text>
        <View style={styles.row}>
          <Ionicons
            name={isOnline ? 'cloud-done-outline' : 'cloud-offline-outline'}
            size={20}
            color={isOnline ? '#52C41A' : '#FAAD14'}
          />
          <Text style={styles.rowText}>
            {isOnline ? `在线（${type}）` : '离线模式'}
          </Text>
        </View>
        <View style={styles.row}>
          <Ionicons name="time-outline" size={20} color="#8C8C8C" />
          <Text style={styles.rowText}>
            待同步操作: {queueLength} {queueLength === 0 ? '✓' : ''}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>偏好设置</Text>
        <Pressable style={styles.row}>
          <Ionicons name="notifications-outline" size={20} color="#262626" />
          <Text style={styles.rowText}>推送通知</Text>
          <Ionicons name="chevron-forward" size={18} color="#BFBFBF" />
        </Pressable>
        <Pressable style={styles.row}>
          <Ionicons name="location-outline" size={20} color="#262626" />
          <Text style={styles.rowText}>位置服务</Text>
          <Ionicons name="chevron-forward" size={18} color="#BFBFBF" />
        </Pressable>
        <Pressable style={styles.row}>
          <Ionicons name="language-outline" size={20} color="#262626" />
          <Text style={styles.rowText}>语言: 简体中文</Text>
          <Ionicons name="chevron-forward" size={18} color="#BFBFBF" />
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>关于</Text>
        <View style={styles.row}>
          <Text style={styles.rowText}>版本</Text>
          <Text style={styles.rowMeta}>0.1.0</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowText}>构建</Text>
          <Text style={styles.rowMeta}>dev</Text>
        </View>
      </View>

      <Pressable style={styles.signOut} onPress={handleSignOut}>
        <Text style={styles.signOutText}>退出登录</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { padding: 16, paddingBottom: 48, gap: 16 },
  hero: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 12,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E6F4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 20, fontWeight: '600', marginTop: 12 },
  email: { color: '#8C8C8C', marginTop: 4 },
  roleBadge: {
    marginTop: 8,
    backgroundColor: '#E6F4FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: { color: '#0050B3', fontWeight: '600', fontSize: 12 },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8C8C8C',
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F0F0F0',
  },
  rowText: { flex: 1, fontSize: 15, color: '#262626' },
  rowMeta: { color: '#8C8C8C' },
  signOut: {
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  signOutText: { color: '#FF4D4F', fontWeight: '600', fontSize: 15 },
});
