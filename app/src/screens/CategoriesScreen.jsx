import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const categories = [
  { id: '1', name: 'Computer Science', tag: 'Computer science', icon: 'computer' },
  { id: '2', name: 'Management', tag: 'Management', icon: 'business' },
  { id: '3', name: 'Biology', tag: 'Biology', icon: 'biotech' },
  { id: '4', name: 'Mathematics', tag: 'Mathematics', icon: 'functions' },
  { id: '5', name: 'Medicine', tag: 'Medicine', icon: 'medical-services' },
  { id: '6', name: 'Economics', tag: 'Economics', icon: 'show-chart' },
  { id: '7', name: 'Physics', tag: 'Physics', icon: 'science' },
  { id: '8', name: 'Artificial Intelligence', tag: 'Artificial intelligence', icon: 'psychology' }
];

export default function CategoriesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  
  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => navigation.navigate('CategoryDetail', { category: item.tag })}
    >
      <View style={styles.iconContainer}>
        <MaterialIcons name={item.icon} size={32} color={colors.primary} />
      </View>
      <Text style={styles.cardTitle}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Categories</Text>
      </View>
      <FlatList
        data={categories}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        numColumns={2}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  header: { height: 60, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primary },
  list: { padding: 16 },
  card: { flex: 1, backgroundColor: colors.white, margin: 8, padding: 24, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.border, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  iconContainer: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.gray50, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: colors.textDark, textAlign: 'center' }
});
