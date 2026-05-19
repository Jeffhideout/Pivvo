import { useRouter } from 'expo-router';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace('/home' as any);
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        Alert.alert('Error', 'No account found with this email!! Sign up instead!!');
      } else if (error.code === 'auth/wrong-password') {
        Alert.alert('Error', 'Wrong password!! Try again or reset your password!!');
      } else if (error.code === 'auth/invalid-email') {
        Alert.alert('Error', 'Please enter a valid email address!!');
      } else if (error.code === 'auth/too-many-requests') {
        Alert.alert('Error', 'Too many failed attempts!! Please try again later!!');
      } else {
        Alert.alert('Error', 'Login failed!! Please check your details and try again!!');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert('Reset Password', 'Please enter your email address first!!');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        'Email Sent!! 📧',
        `Password reset link sent to ${email}!! Check your inbox!!`
      );
    } catch (error: any) {
      Alert.alert('Error', 'Could not send reset email!! Please check your email address!!');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled">

      <Text style={styles.logo}>Pivvo</Text>
      <Text style={styles.title}>Welcome Back!! 👋</Text>
      <Text style={styles.subtitle}>
        Login to continue your Pivvo journey!! 🇰🇪
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#999"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.passwordContainer}>
        <TextInput
          style={styles.passwordInput}
          placeholder="Password"
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.showPasswordBtn}
          onPress={() => setShowPassword(!showPassword)}>
          <Text style={styles.showPasswordText}>
            {showPassword ? '🙈' : '👁️'}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.forgotPassword}
        onPress={handleForgotPassword}>
        <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
        onPress={handleLogin}
        disabled={loading}>
        <Text style={styles.loginText}>
          {loading ? 'Logging in...' : 'Login 🚀'}
        </Text>
      </TouchableOpacity>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        style={styles.signupLink}
        onPress={() => router.push('/signup' as any)}>
        <Text style={styles.signupLinkText}>
          Don't have an account?{' '}
          <Text style={styles.signupLinkBold}>Sign Up</Text>
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.backToOnboarding}
        onPress={() => router.push('/onboarding' as any)}>
        <Text style={styles.backToOnboardingText}>← Back to Welcome</Text>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  contentContainer: {
    padding: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FF4458',
    textAlign: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  input: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: '#fff',
    color: '#333',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 12,
    backgroundColor: '#fff',
    marginBottom: 8,
  },
  passwordInput: {
    flex: 1,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#333',
  },
  showPasswordBtn: {
    paddingHorizontal: 16,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showPasswordText: {
    fontSize: 20,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 32,
    paddingVertical: 4,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#FF4458',
    fontWeight: '600',
  },
  loginBtn: {
    width: '100%',
    height: 56,
    backgroundColor: '#FF4458',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  loginBtnDisabled: {
    opacity: 0.7,
  },
  loginText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#FFD0D0',
  },
  dividerText: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  signupLink: {
    alignItems: 'center',
    marginBottom: 16,
  },
  signupLinkText: {
    fontSize: 15,
    color: '#666',
  },
  signupLinkBold: {
    color: '#FF4458',
    fontWeight: '700',
  },
  backToOnboarding: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  backToOnboardingText: {
    fontSize: 14,
    color: '#999',
  },
});