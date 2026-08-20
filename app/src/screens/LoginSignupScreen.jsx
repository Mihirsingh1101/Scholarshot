import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from '../services/supabase';
import { colors } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

// Required for web to complete the auth session
WebBrowser.maybeCompleteAuthSession();

export default function LoginSignupScreen({ navigation }) {
  const { login, signup, error } = useAppContext();
  
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const result = await login(cleanEmail, password);
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (err) {
      Alert.alert('Login Failed', err?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password || !confirmPassword) {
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
      const result = await signup(cleanEmail, password);
      if (result?.session) {
        navigation.navigate('Onboarding');
      } else {
        Alert.alert('Success', 'Account created. Please verify your email, then sign in.');
      }
    } catch (err) {
      Alert.alert('Signup Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      // Create a redirect URI for the app
      const redirectTo = makeRedirectUri();
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true, // We handle the redirect manually with WebBrowser
        },
      });

      if (error) throw error;

      if (data?.url) {
        // Open the Google Auth page in a secure in-app browser
        const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        
        if (res.type === 'success') {
          // Parse the session URL that Supabase redirected back to
          const parsedUrl = Linking.parse(res.url);
          const params = new URLSearchParams(parsedUrl.queryParams || parsedUrl.fragment);
          const access_token = params.get('access_token');
          const refresh_token = params.get('refresh_token');

          if (access_token && refresh_token) {
            const { error: sessionError } = await supabase.auth.setSession({
              access_token,
              refresh_token,
            });
            if (sessionError) throw sessionError;
            
            navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
          } else {
            console.log("No tokens found in URL:", res.url);
          }
        }
      }
    } catch (err) {
      console.error('Google Auth Error:', err);
      Alert.alert('Google Sign-in Failed', err.message);
    } finally {
      setGoogleLoading(false);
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
            editable={!loading && !googleLoading}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Enter your password" 
            placeholderTextColor={colors.gray300} 
            secureTextEntry 
            value={password}
            onChangeText={setPassword}
            editable={!loading && !googleLoading}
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
                editable={!loading && !googleLoading}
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
            disabled={loading || googleLoading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.loginBtnText}>{isSignup ? 'Sign Up' : 'Sign In'}</Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity 
            style={[styles.googleBtn, googleLoading && styles.disabledBtn]} 
            onPress={handleGoogleLogin}
            disabled={loading || googleLoading}
            activeOpacity={0.8}
          >
            {googleLoading ? (
              <ActivityIndicator color={colors.textDark} />
            ) : (
              <View style={styles.googleBtnContent}>
                <MaterialIcons name="g-mobiledata" size={32} color="#DB4437" style={{ marginLeft: -12, marginRight: 4 }} />
                <Text style={styles.googleBtnText}>Continue with Google</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {isSignup ? 'Already have an account? ' : "Don't have an account? "}
          </Text>
          <TouchableOpacity onPress={() => setIsSignup(!isSignup)} disabled={loading || googleLoading}>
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
  loginBtn: { backgroundColor: colors.primary, height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  disabledBtn: { opacity: 0.6 },
  loginBtnText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
  errorText: { color: '#d32f2f', fontSize: 14, marginBottom: 8 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: 16, color: colors.secondary, fontSize: 14, fontWeight: 'bold' },
  googleBtn: { backgroundColor: colors.white, height: 50, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  googleBtnContent: { flexDirection: 'row', alignItems: 'center' },
  googleBtnText: { color: colors.textDark, fontWeight: 'bold', fontSize: 16 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 40 },
  footerText: { color: colors.secondary, fontSize: 16 },
  signupText: { color: colors.primary, fontWeight: 'bold', fontSize: 16 }
});
