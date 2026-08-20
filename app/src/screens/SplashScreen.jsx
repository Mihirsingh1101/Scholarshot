import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../theme/colors';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>ScholarShorts</Text>
      <Text style={styles.subtitle}>Research in brief</Text>
      <ActivityIndicator size="large" color={colors.white} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 40, fontWeight: 'bold', color: colors.white, letterSpacing: 1 },
  subtitle: { fontSize: 18, color: colors.gray200, marginTop: 8 },
  loader: { marginTop: 40 }
});
