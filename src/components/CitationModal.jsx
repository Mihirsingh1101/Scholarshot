import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

const generateRIS = (paper) => {
  return `TY  - JOUR\nT1  - ${paper.title}\nAU  - ${paper.authors}\nPY  - ${paper.year}\nJO  - ${paper.journal}\nER  - `;
};

export default function CitationModal({ visible, onClose, paper }) {
  if (!paper) return null;

  const apa = `${paper.authors} (${paper.year}). ${paper.title}. ${paper.journal}.`;
  
  const handleExport = async (type) => {
    try {
      const risContent = generateRIS(paper);
      const fileUri = FileSystem.cacheDirectory + `${paper.id}_citation.ris`;
      await FileSystem.writeAsStringAsync(fileUri, risContent, { encoding: FileSystem.EncodingType.UTF8 });
      
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/x-research-info-systems',
          dialogTitle: `Export to ${type}`,
          UTI: 'public.plain-text'
        });
      } else {
        alert('Sharing is not available on this device');
      }
    } catch (e) {
      console.error(e);
      alert('Failed to export citation.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Citation & Export</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialIcons name="close" size={24} color={colors.secondary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.content}>
            <Text style={styles.sectionTitle}>APA Format</Text>
            <View style={styles.citationBox}>
              <Text style={styles.citationText}>{apa}</Text>
            </View>

            <Text style={styles.sectionTitle}>Export to Managers</Text>
            <View style={styles.exportButtons}>
              <TouchableOpacity style={styles.exportBtn} onPress={() => handleExport('Mendeley')}>
                <Text style={styles.exportBtnText}>Mendeley</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.exportBtn} onPress={() => handleExport('Zotero')}>
                <Text style={styles.exportBtnText}>Zotero</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: { backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '60%', padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: typography.sizes.xl, fontWeight: typography.weights.bold, color: colors.primary },
  content: { flex: 1 },
  sectionTitle: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: colors.secondary, marginBottom: 10, marginTop: 15 },
  citationBox: { backgroundColor: colors.gray50, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  citationText: { fontSize: typography.sizes.sm, color: colors.secondary, lineHeight: 20 },
  exportButtons: { flexDirection: 'row', gap: 10 },
  exportBtn: { flex: 1, backgroundColor: colors.white, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  exportBtnText: { color: colors.secondary, fontWeight: typography.weights.bold, fontSize: typography.sizes.sm }
});
