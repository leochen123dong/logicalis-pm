/**
 * OfflineAwareButton — a Pressable that shows the offline indicator
 * inside the button label when the device is offline. Wraps the
 * common case of "submit this form, the network may or may not be up".
 */
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

export interface OfflineAwareButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}

export function OfflineAwareButton({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: OfflineAwareButtonProps) {
  const { isOnline } = useNetworkStatus();

  const colors = {
    primary: { bg: '#0050B3', fg: '#FFFFFF', border: 'transparent' },
    secondary: { bg: '#FFFFFF', fg: '#0050B3', border: '#0050B3' },
    danger: { bg: '#FF4D4F', fg: '#FFFFFF', border: 'transparent' },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          borderWidth: variant === 'secondary' ? 1 : 0,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.fg} />
      ) : (
        <View style={styles.content}>
          <Text style={[styles.text, { color: colors.fg }]}>{title}</Text>
          {!isOnline && (
            <View style={styles.offlineTag}>
              <Ionicons name="cloud-offline" size={12} color={colors.fg} />
              <Text style={[styles.offlineText, { color: colors.fg }]}>离线</Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { fontSize: 15, fontWeight: '600' },
  offlineTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  offlineText: { fontSize: 10, fontWeight: '600' },
});
