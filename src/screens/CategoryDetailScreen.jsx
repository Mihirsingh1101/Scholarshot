import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getPapersByCategory } from '../services/api';
import SwipePager from '../components/SwipePager';
import { colors } from '../theme/colors';

export default function CategoryDetailScreen({ route, navigation }) {
  const { category } = route.params;
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPapersByCategory(category)
      .then(data => {
        setPapers(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [category]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{category}</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : papers.length === 0 ? (
        <View style={styles.center}>
          <MaterialIcons name="hourglass-empty" size={64} color={colors.gray300} />
          <Text style={styles.comingSoon}>Coming Soon</Text>
          <Text style={styles.subText}>More papers for this category will be added shortly.</Text>
        </View>
      ) : (
        <SwipePager papers={papers} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  header: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  comingSoon: { marginTop: 16, fontSize: 24, fontWeight: 'bold', color: colors.secondary },
  subText: { marginTop: 8, fontSize: 16, color: colors.gray300, textAlign: 'center' }
});
