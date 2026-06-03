import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { colors } from '../theme/colors';

export default function ProfileScreen() {
  const { user, logout } = useAppContext();

  const menuItems = [
    { icon: 'settings', label: 'Settings' },
    { icon: 'help-outline', label: 'Help & Support' },
    { icon: 'logout', label: 'Sign Out', onPress: logout },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>
      
      <View style={styles.profileSection}>
        <View style={styles.avatarPlaceholder}>
          <MaterialIcons name="person" size={48} color={colors.secondary} />
        </View>
        <Text style={styles.name}>{user?.name || 'Research User'}</Text>
        <Text style={styles.email}>{user?.email || 'researcher@university.edu'}</Text>
      </View>

      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <TouchableOpacity key={index} style={styles.menuItem} onPress={item.onPress}>
            <View style={styles.menuItemLeft}>
              <MaterialIcons name={item.icon} size={24} color={colors.secondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={colors.gray300} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  header: { height: 60, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primary },
  profileSection: { alignItems: 'center', padding: 32, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  avatarPlaceholder: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.gray100, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  name: { fontSize: 24, fontWeight: 'bold', color: colors.primary, marginBottom: 4 },
  email: { fontSize: 16, color: colors.secondary },
  menuContainer: { marginTop: 24, backgroundColor: colors.white, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.gray50 },
  menuItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  menuLabel: { fontSize: 16, color: colors.textDark }
});
