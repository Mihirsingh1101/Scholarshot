import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { supabase } from '../services/supabase';
import { colors } from '../theme/colors';

const TAGS = [
  'Computer science', 'Physics', 'Medicine', 'Biology', 
  'Mathematics', 'Economics', 'Management', 'Artificial intelligence'
];

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAppContext();
  const insets = useSafeAreaInsets();
  
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({ interested_tags: [], custom_keywords: [] });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('user_profiles').select('*').eq('id', user.uid).single();
      if (!error && data) {
        setProfile({
          interested_tags: data.interested_tags || [],
          custom_keywords: data.custom_keywords || []
        });
        setKeywordInput((data.custom_keywords || []).join(', '));
      }
    } catch (e) {
      console.log('Error loading profile', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tag) => {
    const current = profile.interested_tags;
    if (current.includes(tag)) {
      setProfile({ ...profile, interested_tags: current.filter(t => t !== tag) });
    } else {
      setProfile({ ...profile, interested_tags: [...current, tag] });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const keywordArray = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
      const { error } = await supabase.from('user_profiles').upsert({
        id: user.uid,
        interested_tags: profile.interested_tags,
        custom_keywords: keywordArray
      });
      if (error) throw error;
      setEditing(false);
      setProfile({ ...profile, custom_keywords: keywordArray });
    } catch (e) {
      alert("Failed to save: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>
        <View style={styles.guestContainer}>
          <MaterialIcons name="person-outline" size={64} color={colors.secondary} />
          <Text style={styles.guestTitle}>Sign in to Personalize</Text>
          <Text style={styles.guestText}>Create a profile to get a personalized feed of papers, save bookmarks, and configure your interests.</Text>
          <TouchableOpacity style={styles.btnPrimary} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.btnPrimaryText}>Sign In or Create Account</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>
      
      <ScrollView>
        <View style={styles.profileSection}>
          <View style={styles.avatarPlaceholder}>
            <MaterialIcons name="person" size={48} color={colors.secondary} />
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>

        <View style={styles.preferencesSection}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={styles.sectionTitle}>Content Preferences</Text>
            {editing ? (
              <TouchableOpacity onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.primary} /> : <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Save</Text>}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setEditing(true)}>
                <Text style={{ color: colors.secondary, fontWeight: 'bold' }}>Edit</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading && !editing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <>
              <Text style={styles.label}>Interested Fields</Text>
              <View style={styles.tagGrid}>
                {editing ? (
                  TAGS.map(tag => {
                    const isSelected = profile.interested_tags.includes(tag);
                    return (
                      <TouchableOpacity 
                        key={tag} 
                        style={[styles.tagBadge, isSelected && styles.tagBadgeSelected]}
                        onPress={() => toggleTag(tag)}
                      >
                        <Text style={[styles.tagText, isSelected && styles.tagTextSelected]}>{tag}</Text>
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  profile.interested_tags.length > 0 ? (
                    profile.interested_tags.map(tag => (
                      <View key={tag} style={[styles.tagBadge, styles.tagBadgeSelected]}>
                        <Text style={styles.tagTextSelected}>{tag}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={{ color: colors.gray300 }}>No fields selected.</Text>
                  )
                )}
              </View>

              <Text style={[styles.label, { marginTop: 24 }]}>Custom Keywords</Text>
              {editing ? (
                <TextInput
                  style={styles.input}
                  placeholder="e.g. neural networks, crispr"
                  value={keywordInput}
                  onChangeText={setKeywordInput}
                />
              ) : (
                <Text style={{ color: colors.textDark, lineHeight: 24 }}>
                  {profile.custom_keywords?.length > 0 ? profile.custom_keywords.join(', ') : 'No custom keywords set.'}
                </Text>
              )}
            </>
          )}
        </View>

        <View style={styles.menuContainer}>
          <TouchableOpacity style={styles.menuItem} onPress={logout}>
            <View style={styles.menuItemLeft}>
              <MaterialIcons name="logout" size={24} color={colors.danger} />
              <Text style={[styles.menuLabel, { color: colors.danger }]}>Sign Out</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={colors.gray300} />
          </TouchableOpacity>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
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
  preferencesSection: { padding: 24, backgroundColor: colors.white, marginTop: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.textDark },
  label: { fontSize: 14, fontWeight: 'bold', color: colors.secondary, marginBottom: 12 },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagBadge: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  tagBadgeSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  tagText: { color: colors.textDark, fontWeight: '500', fontSize: 14 },
  tagTextSelected: { color: colors.white, fontWeight: 'bold', fontSize: 14 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, fontSize: 16, color: colors.textDark },
  guestContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  guestTitle: { fontSize: 24, fontWeight: 'bold', color: colors.textDark, marginTop: 16, marginBottom: 8 },
  guestText: { fontSize: 16, color: colors.secondary, textAlign: 'center', marginBottom: 32, lineHeight: 24 },
  btnPrimary: { backgroundColor: colors.primary, paddingVertical: 14, paddingHorizontal: 32, borderRadius: 12 },
  btnPrimaryText: { color: colors.white, fontWeight: 'bold', fontSize: 16 }
});
