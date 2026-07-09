/**
 * Sign-up screen. We collect full name + email + password, then send
 * an email verification code. Field engineers are provisioned by HR
 * via Clerk's backend in production; this screen mostly exists for
 * dev / demo.
 */
import { useSignUp } from '@clerk/clerk-expo';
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

export default function SignUpScreen() {
  const { signUp, setActive, isLoaded } = useSignUp();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSignUpPress = async () => {
    if (!isLoaded) return;
    setSubmitting(true);
    setError(null);
    try {
      await signUp.create({
        emailAddress,
        password,
        firstName: fullName.split(' ')[0],
        lastName: fullName.split(' ').slice(1).join(' ') || undefined,
      });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setPendingVerification(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败');
    } finally {
      setSubmitting(false);
    }
  };

  const onVerifyPress = async () => {
    if (!isLoaded) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code });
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
          <View style={styles.card}>
            {!pendingVerification ? (
              <>
                <Text style={styles.title}>创建账号</Text>
                <Text style={styles.label}>姓名</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="张工"
                />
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
                  placeholder="至少 12 位"
                />
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <Pressable
                  onPress={onSignUpPress}
                  disabled={submitting}
                  style={[styles.button, submitting && styles.buttonDisabled]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>发送验证码</Text>
                  )}
                </Pressable>
                <Link href="/(auth)/sign-in" style={styles.link}>
                  已有账号？返回登录
                </Link>
              </>
            ) : (
              <>
                <Text style={styles.title}>验证邮箱</Text>
                <Text style={styles.hint}>验证码已发送至 {emailAddress}</Text>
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
                    <Text style={styles.buttonText}>验证并登录</Text>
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    gap: 8,
  },
  title: { fontSize: 24, fontWeight: '700', color: '#0050B3', marginBottom: 8 },
  hint: { color: '#666', marginBottom: 8 },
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
