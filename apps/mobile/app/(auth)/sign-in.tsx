/**
 * Sign-in screen. Uses Clerk's pre-built UI component so we get
 * passwordless + social logins for free, but the layout is custom to
 * match the Logicalis brand (blue #0050B3).
 */
import { useSignIn } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSignInPress = async () => {
    if (!isLoaded) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await signIn.create({
        identifier: emailAddress,
        password,
      });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        router.replace('/(tabs)/tickets');
      } else if (result.status === 'needs_second_factor') {
        setPendingVerification(true);
      } else {
        setError('登录未完成，请稍后再试');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setSubmitting(false);
    }
  };

  const onVerifyPress = async () => {
    if (!isLoaded) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await signIn.attemptSecondFactor({ strategy: 'email_code', code });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        router.replace('/(tabs)/tickets');
      } else {
        setError('验证未完成');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '验证失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <View style={styles.hero}>
            <Ionicons name="construct" size={48} color="#FFFFFF" />
            <Text style={styles.title}>Logicalis 现场</Text>
            <Text style={styles.subtitle}>工程师作业平台</Text>
          </View>

          <View style={styles.card}>
            {!pendingVerification ? (
              <>
                <Text style={styles.label}>邮箱</Text>
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={emailAddress}
                  onChangeText={setEmailAddress}
                  placeholder="engineer@logicalis.cn"
                />
                <Text style={styles.label}>密码</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <Pressable
                  onPress={onSignInPress}
                  disabled={submitting}
                  style={[styles.button, submitting && styles.buttonDisabled]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>登录</Text>
                  )}
                </Pressable>
                <Link href="/(auth)/sign-up" style={styles.link}>
                  没有账号？立即注册
                </Link>
              </>
            ) : (
              <>
                <Text style={styles.label}>邮箱验证码</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  value={code}
                  onChangeText={setCode}
                  placeholder="6 位验证码"
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <Pressable
                  onPress={onVerifyPress}
                  disabled={submitting}
                  style={[styles.button, submitting && styles.buttonDisabled]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>验证</Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0050B3' },
  flex: { flex: 1 },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 32 },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', marginTop: 12 },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    gap: 8,
  },
  label: { fontSize: 13, color: '#666', marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#D9D9D9',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  button: {
    marginTop: 16,
    backgroundColor: '#0050B3',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  link: { color: '#0050B3', textAlign: 'center', marginTop: 12 },
  error: { color: '#FF4D4F', marginTop: 8 },
});
