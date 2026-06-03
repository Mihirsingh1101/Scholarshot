import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

export default function LoginSignupScreen({ navigation }) {
  const { login, signup, error } = useAppContext();
  
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    console.log('Login button pressed', { email });
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting login...');
      const result = await login(email, password);
      console.log('Login successful, result:', result);
    } catch (err) {
      console.error('Login error:', err);
      Alert.alert('Login Failed', err?.message || 'Unknown error');
    } finally {
      console.log('Login finally block executed');
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(email, password);
      if (result?.session) {
        Alert.alert('Success', 'Account created!');
      } else {
        Alert.alert('Success', 'Account created. Please verify your email, then sign in.');
      }
    } catch (err) {
      Alert.alert('Signup Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{isSignup ? 'Create Account' : 'Welcome Back'}</Text>
          <Text style={styles.subtitle}>
            {isSignup 
              ? 'Sign up to save and cite your favorite papers.' 
              : 'Sign in to save and cite your favorite papers.'}
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Enter your email" 
            placeholderTextColor={colors.gray300} 
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Enter your password" 
            placeholderTextColor={colors.gray300} 
            secureTextEntry 
            value={password}
            onChangeText={setPassword}
            editable={!loading}
          />

          {isSignup && (
            <>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput 
                style={styles.input} 
                placeholder="Confirm your password" 
                placeholderTextColor={colors.gray300} 
                secureTextEntry 
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                editable={!loading}
              />
            </>
          )}

          {!isSignup && (
            <TouchableOpacity style={styles.forgotBtn}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity 
            style={[styles.loginBtn, loading && styles.disabledBtn]} 
            onPress={isSignup ? handleSignup : handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.loginBtnText}>{isSignup ? 'Sign Up' : 'Sign In'}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          </Text>
          <TouchableOpacity onPress={() => setIsSignup(!isSignup)} disabled={loading}>
            <Text style={styles.signupText}>{isSignup ? 'Sign in' : 'Sign up'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  header: { marginBottom: 40 },
  title: { fontSize: 32, fontWeight: 'bold', color: colors.primary, marginBottom: 8 },
  subtitle: { fontSize: 16, color: colors.secondary, lineHeight: 24 },
  form: { gap: 16 },
  label: { fontSize: 14, fontWeight: 'bold', color: colors.textDark, marginBottom: -8 },
  input: { height: 50, backgroundColor: colors.gray50, borderRadius: 8, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border, fontSize: 16, color: colors.textDark },
  forgotBtn: { alignSelf: 'flex-end' },
  forgotText: { color: colors.primary, fontWeight: 'bold', fontSize: 14 },
  loginBtn: { backgroundColor: colors.primary, height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  disabledBtn: { opacity: 0.6 },
  loginBtnText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
  errorText: { color: '#d32f2f', fontSize: 14, marginBottom: 8 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 40 },
  footerText: { color: colors.secondary, fontSize: 16 },
  signupText: { color: colors.primary, fontWeight: 'bold', fontSize: 16 }
});
