import React from 'react';
import { View, Text, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Search</Text>
      </View>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={24} color={colors.secondary} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search papers, authors, topics..."
            placeholderTextColor={colors.gray300}
          />
        </View>
      </View>
      <View style={styles.content}>
        <MaterialIcons name="search" size={64} color={colors.gray200} />
        <Text style={styles.emptyText}>Find your next research paper</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  header: { height: 60, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primary },
  searchContainer: { padding: 16, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.gray50, paddingHorizontal: 16, borderRadius: 12, height: 48, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, marginLeft: 12, fontSize: 16, color: colors.textDark },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, color: colors.secondary }
});
