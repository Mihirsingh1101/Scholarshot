import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { colors } from '../theme/colors';
import { MaterialIcons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

const TAGS = [
  'Computer science', 'Physics', 'Medicine', 'Biology', 
  'Mathematics', 'Economics', 'Management', 'Artificial intelligence'
];

const EXPERIENCE_LEVELS = [
  'Undergraduate Student', 'Master\'s Student', 'PhD Candidate', 
  'Postdoc Researcher', 'Professor', 'Industry Professional', 'Enthusiast'
];

export default function OnboardingScreen({ navigation }) {
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [experience, setExperience] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [keywords, setKeywords] = useState('');

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleFinish = async () => {
    if (selectedTags.length === 0) {
      alert("Please select at least one field of study so we can recommend papers!");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      const keywordArray = keywords.split(',').map(k => k.trim()).filter(Boolean);

      const { error } = await supabase.from('user_profiles').upsert({
        id: user.id,
        experience_level: experience || null,
        interested_tags: selectedTags,
        custom_keywords: keywordArray,
      });

      if (error) throw error;
      
      // Go to main app
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (err) {
      alert(err.message);
      setSaving(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Where are you in your journey?</Text>
      <Text style={styles.subtitle}>This helps us tailor the complexity of explanations.</Text>
      
      <ScrollView style={{ flex: 1, marginTop: 20 }}>
        {EXPERIENCE_LEVELS.map(level => (
          <TouchableOpacity 
            key={level} 
            style={[styles.optionCard, experience === level && styles.optionCardSelected]}
            onPress={() => setExperience(level)}
          >
            <Text style={[styles.optionText, experience === level && styles.optionTextSelected]}>{level}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep(2)}>
          <Text style={styles.btnSecondaryText}>Skip</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnPrimary} onPress={() => setStep(2)}>
          <Text style={styles.btnPrimaryText}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>What fields interest you?</Text>
      <Text style={styles.subtitle}>Required. We use this to curate your personalized feed.</Text>
      
      <ScrollView style={{ flex: 1, marginTop: 20 }}>
        <View style={styles.tagGrid}>
          {TAGS.map(tag => {
            const isSelected = selectedTags.includes(tag);
            return (
              <TouchableOpacity 
                key={tag} 
                style={[styles.tagBadge, isSelected && styles.tagBadgeSelected]}
                onPress={() => toggleTag(tag)}
              >
                <Text style={[styles.tagText, isSelected && styles.tagTextSelected]}>{tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep(1)}>
          <Text style={styles.btnSecondaryText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.btnPrimary, selectedTags.length === 0 && { opacity: 0.5 }]} 
          onPress={() => {
            if (selectedTags.length > 0) setStep(3);
          }}
          disabled={selectedTags.length === 0}
        >
          <Text style={styles.btnPrimaryText}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Any specific keywords?</Text>
      <Text style={styles.subtitle}>Optional. e.g., "neural networks, black holes, crispr"</Text>
      
      <View style={{ flex: 1, marginTop: 20 }}>
        <TextInput
          style={styles.input}
          placeholder="Type keywords separated by commas"
          placeholderTextColor={colors.gray300}
          value={keywords}
          onChangeText={setKeywords}
          multiline
        />
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.btnSecondary} onPress={() => setStep(2)}>
          <Text style={styles.btnSecondaryText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnPrimary} onPress={handleFinish} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnPrimaryText}>Finish & Dive In</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
      </View>
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight, paddingTop: 60 },
  progressBar: { height: 4, backgroundColor: colors.border, width: '100%' },
  progressFill: { height: '100%', backgroundColor: colors.primary },
  stepContainer: { flex: 1, padding: 24 },
  title: { fontSize: 28, fontWeight: 'bold', color: colors.textDark, marginBottom: 8 },
  subtitle: { fontSize: 16, color: colors.secondary, marginBottom: 16 },
  optionCard: { padding: 16, backgroundColor: colors.white, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  optionCardSelected: { borderColor: colors.primary, backgroundColor: '#eff6ff' },
  optionText: { fontSize: 16, color: colors.textDark, fontWeight: '500' },
  optionTextSelected: { color: colors.primary, fontWeight: 'bold' },
  tagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tagBadge: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  tagBadgeSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  tagText: { color: colors.textDark, fontWeight: '500' },
  tagTextSelected: { color: colors.white, fontWeight: 'bold' },
  input: { backgroundColor: colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border, fontSize: 16, minHeight: 120, textAlignVertical: 'top' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 24, paddingBottom: 24 },
  btnSecondary: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, backgroundColor: colors.gray50, borderWidth: 1, borderColor: colors.border },
  btnSecondaryText: { color: colors.textDark, fontWeight: 'bold', fontSize: 16 },
  btnPrimary: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, backgroundColor: colors.primary, flex: 1, marginLeft: 16, alignItems: 'center' },
  btnPrimaryText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
});
