import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Image, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getPaperDetails } from '../services/api';
import BookmarkButton from '../components/BookmarkButton';
import CitationModal from '../components/CitationModal';
import { exportCitation } from '../utils/exportHelper';
import { colors } from '../theme/colors';

export default function PaperDetailScreen({ route, navigation }) {
  const { paperId } = route.params;
  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [citationVisible, setCitationVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPaperDetails(paperId).then(data => {
      if (!cancelled) {
        setPaper(data || null);
        setLoading(false);
      }
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [paperId]);

  const handleAuthorPress = () => {
    if (paper?.authorId) {
      navigation.navigate('ResearcherProfile', { authorId: paper.authorId });
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!paper) return <View style={styles.center}><Text>Paper not found</Text></View>;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {paper.imageUrl ? (
          <Image source={{ uri: paper.imageUrl }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroImage, styles.heroPlaceholder]} />
        )}
        
        <View style={styles.mainInfo}>
          <Text style={styles.tag}>{(paper.tag || '').toUpperCase()}</Text>
          <Text style={styles.title}>{paper.title}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
            {paper.authorsList && paper.authorsList.length > 0 ? (
              paper.authorsList.map((author, index, array) => (
                <React.Fragment key={index}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('ResearcherProfile', { authorId: author.id, authorName: author.name })}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    style={styles.authorRow}
                  >
                    <MaterialIcons name="person" size={14} color={colors.primary} />
                    <Text style={[styles.authors, styles.authorLink]}>
                      {author.name}
                    </Text>
                  </TouchableOpacity>
                  {index < array.length - 1 && <Text style={styles.authors}>, </Text>}
                </React.Fragment>
              ))
            ) : paper.authors ? (
              paper.authors.split(',').map((authorName, index, array) => (
                <React.Fragment key={index}>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('ResearcherProfile', { authorId: null, authorName: authorName.trim() })}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    style={styles.authorRow}
                  >
                    <MaterialIcons name="person" size={14} color={colors.primary} />
                    <Text style={[styles.authors, styles.authorLink]}>
                      {authorName.trim()}
                    </Text>
                  </TouchableOpacity>
                  {index < array.length - 1 && <Text style={styles.authors}>, </Text>}
                </React.Fragment>
              ))
            ) : <Text style={styles.authors}>Unknown Author</Text>}
            <Text style={styles.authors}> ({paper.year})</Text>
          </View>
          {paper.journal ? (
            <TouchableOpacity onPress={() => navigation.navigate('JournalProfile', { journalName: paper.journal })} activeOpacity={0.7}>
              <Text style={[styles.journal, { color: colors.primary, textDecorationLine: 'underline' }]}>{paper.journal}</Text>
            </TouchableOpacity>
          ) : null}
          {paper.doi && <Text style={styles.doi}>DOI: {paper.doi}</Text>}
        </View>

        <View style={styles.abstractSection}>
          <Text style={styles.sectionTitle}>Abstract</Text>
          <Text style={styles.abstractText}>{paper.fullAbstract || paper.abstract}</Text>
        </View>

        <View style={styles.toolbar}>
          <TouchableOpacity 
            style={[styles.pdfButton, !paper.pdfUrl && styles.pdfButtonDisabled]} 
            onPress={() => paper.pdfUrl && Linking.openURL(paper.pdfUrl)}
            disabled={!paper.pdfUrl}
          >
            <MaterialIcons name="picture-as-pdf" size={20} color={colors.white} />
            <Text style={styles.pdfButtonText}>Read Full PDF</Text>
          </TouchableOpacity>

          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setCitationVisible(true)}>
              <MaterialIcons name="format-quote" size={20} color={colors.secondary} />
              <Text style={styles.actionBtnText}>Cite</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtn} onPress={() => exportCitation(paper, 'Mendeley')}>
              <Text style={styles.actionBtnText}>Mendeley</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={() => exportCitation(paper, 'Zotero')}>
              <Text style={styles.actionBtnText}>Zotero</Text>
            </TouchableOpacity>

            <BookmarkButton paper={paper} style={styles.bookmarkWrapper} iconSize={20} />
          </View>
        </View>
      </ScrollView>

      <CitationModal visible={citationVisible} onClose={() => setCitationVisible(false)} paper={paper} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primary },
  content: { flex: 1 },
  heroImage: { width: '100%', height: 200 },
  heroPlaceholder: { backgroundColor: '#e5e7eb' },
  mainInfo: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  tag: { color: colors.primary, fontWeight: 'bold', fontSize: 12, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.primary, marginBottom: 12 },
  authors: { fontSize: 16, color: colors.secondary, marginBottom: 4 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4, paddingVertical: 2 },
  authorLink: { color: colors.primary, fontWeight: '600' },
  journal: { fontSize: 16, color: colors.secondary, fontStyle: 'italic', marginBottom: 4 },
  doi: { fontSize: 14, color: colors.secondary, marginTop: 8 },
  abstractSection: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: colors.primary, marginBottom: 12 },
  abstractText: { fontSize: 16, color: colors.secondary, lineHeight: 24 },
  toolbar: { padding: 20, backgroundColor: colors.gray50, borderTopWidth: 1, borderTopColor: colors.border },
  pdfButton: { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 14, borderRadius: 8, gap: 8, marginBottom: 16 },
  pdfButtonDisabled: { opacity: 0.5 },
  pdfButtonText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
  actionsGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  actionBtn: { flex: 1, minWidth: '30%', backgroundColor: colors.white, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 4 },
  actionBtnText: { color: colors.secondary, fontSize: 12, fontWeight: 'bold' },
  bookmarkWrapper: { flex: 1, minWidth: '30%' }
});
