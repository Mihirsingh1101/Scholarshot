import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const categories = [
  { id: '1', name: 'Computer Science', icon: 'computer' },
  { id: '2', name: 'management', icon: 'business' },
  { id: '3', name: 'Biology', icon: 'biotech' },
  { id: '4', name: 'Mathematics', icon: 'functions' },
  { id: '5', name: 'Medicine', icon: 'medical-services' },
  { id: '6', name: 'Economics', icon: 'show-chart' },
];

export default function CategoriesScreen({ navigation }) {
  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => navigation.navigate('CategoryDetail', { category: item.name })}
    >
      <View style={styles.iconContainer}>
        <MaterialIcons name={item.icon} size={32} color={colors.primary} />
      </View>
      <Text style={styles.cardTitle}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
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
