import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import BookmarkButton from './BookmarkButton';
import CitationModal from './CitationModal';
import { exportCitation } from '../utils/exportHelper';

export default function PaperCard({ paper }) {
  const navigation = useNavigation();
  const [citationVisible, setCitationVisible] = useState(false);

  return (
    <View style={styles.cardContainer}>
      <View style={styles.card}>
        {/* Top Image Box */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: paper.imageUrl }} style={styles.image} resizeMode="cover" />
          <View style={styles.tagBadge}>
            <Text style={styles.tagText}>{paper.tag.toUpperCase()}</Text>
          </View>
        </View>

        {/* Scrollable Content */}
        <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>{paper.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{paper.authors} ({paper.year})</Text>
            <Text style={styles.metaDot}> • </Text>
            <Text style={styles.metaText}>{paper.journal}</Text>
          </View>
          <Text style={styles.abstract}>{paper.abstract}</Text>
        </ScrollView>

        {/* Bottom Actions Area */}
        <View style={styles.actionsContainer}>
          <View style={styles.mainActionsRow}>
            <TouchableOpacity 
              style={styles.viewButton} 
              activeOpacity={0.8}
              onPress={() => navigation.navigate('PaperDetail', { paperId: paper.id })}
            >
              <MaterialIcons name="open-in-new" size={18} color={colors.white} />
              <Text style={styles.viewButtonText}>View Paper</Text>
            </TouchableOpacity>
            
            <BookmarkButton paper={paper} style={styles.bookmarkButton} />
          </View>

          <View style={styles.secondaryActionsRow}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setCitationVisible(true)}>
              <MaterialIcons name="format-quote" size={16} color={colors.secondary} />
              <Text style={styles.secondaryBtnText}>Cite</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => exportCitation(paper, 'Mendeley')}>
              <Text style={styles.secondaryBtnText}>Mendeley</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => exportCitation(paper, 'Zotero')}>
              <Text style={styles.secondaryBtnText}>Zotero</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <CitationModal visible={citationVisible} onClose={() => setCitationVisible(false)} paper={paper} />
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    flex: 1,
    width: '100%',
    padding: 16,
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
    borderColor: colors.border,
    borderWidth: 1,
  },
  imageContainer: {
    height: 180,
    width: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  tagBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    zIndex: 1,
  },
  tagText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
  contentContainer: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: typography.sizes['2xl'],
    color: colors.primary,
    fontWeight: typography.weights.semibold,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  metaText: {
    fontSize: typography.sizes.sm,
    color: colors.secondary,
    fontWeight: typography.weights.medium,
  },
  metaDot: {
    fontSize: typography.sizes.sm,
    color: colors.secondary,
    marginHorizontal: 4,
  },
  abstract: {
    fontSize: typography.sizes.base,
    color: colors.secondary,
    lineHeight: 24,
  },
  actionsContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.gray50,
  },
  mainActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  viewButton: {
    flex: 1,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  viewButtonText: {
    color: colors.white,
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.sm,
  },
  bookmarkButton: {
    width: 48,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: {
    color: colors.secondary,
    fontWeight: typography.weights.bold,
    fontSize: 12,
  }
});
