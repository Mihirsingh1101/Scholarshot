/**
 * SwipePager
 * High-End Editorial Design ("The Digital Curator")
 *
 * Navigation model:
 *  • VERTICAL swipe  → next / previous paper (outer FlatList, Inshorts-style)
 *  • HORIZONTAL swipe → switch Story ↔ Research mode (inner FlatList)
 */

import React, { useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import BookmarkButton from './BookmarkButton';
import { exportCitation } from '../utils/exportHelper';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// --- Stitch Design Tokens ---
const STITCH = {
  primary: '#003178',
  primaryContainer: '#0d47a1',
  secondary: '#48626e',
  surface: '#f8f9fb',
  surfaceContainerLow: '#f2f4f6',
  surfaceContainerLowest: '#ffffff',
  onSurface: '#191c1e',
  onSurfaceVariant: '#434652',
  outlineVariant: 'rgba(195, 198, 212, 0.4)',
  tertiary: '#602100'
};

// ─────────────────────────────────────────────────────────────────────────────
// Story Mode Panel
// ─────────────────────────────────────────────────────────────────────────────
function StoryPanel({ paper, containerHeight, onAuthorPress }) {
  const navigation = useNavigation();
  const hasStory = paper.storyContent && paper.storyContent.trim().length > 0;

  return (
    <View style={[styles.panel, { width: SCREEN_WIDTH, height: containerHeight }]}>
      {/* Hero image */}
      <View style={styles.heroContainer}>
        {paper.imageUrl ? (
          <Image source={{ uri: paper.imageUrl }} style={styles.heroImage} resizeMode="cover" />
        ) : (
          <View style={[styles.heroImage, styles.heroPlaceholder]} />
        )}
        <View style={styles.heroOverlay} />

        <View style={styles.tagBadge}>
          <Text style={styles.tagText}>{(paper.tag || 'Research').toUpperCase()}</Text>
        </View>

        <View style={styles.swipeHint}>
          <Text style={styles.swipeHintText}>Swipe for Research</Text>
          <MaterialIcons name="chevron-right" size={16} color="rgba(255,255,255,0.9)" />
        </View>
      </View>

      {/* Story content */}
      <ScrollView style={styles.storyContentScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.modeLabel}>
          <MaterialIcons name="auto-stories" size={14} color={STITCH.primary} />
          <Text style={styles.modeLabelText}>Story Mode</Text>
        </View>

        <Text style={styles.storyHeadline} numberOfLines={3}>
          {paper.storyHeadline || paper.title}
        </Text>

        <View style={styles.authorRow}>
          <MaterialIcons name="person-outline" size={16} color={STITCH.primaryContainer} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', flex: 1, marginLeft: 6 }}>
            {paper.authors ? paper.authors.split(',').map((authorName, index, array) => (
              <React.Fragment key={index}>
                <TouchableOpacity onPress={() => onAuthorPress(authorName, paper)} activeOpacity={0.7}>
                  <Text style={[styles.authorLink, { marginLeft: 0 }]} numberOfLines={1}>{authorName.trim()}</Text>
                </TouchableOpacity>
                {index < array.length - 1 && <Text style={styles.authorLink}>, </Text>}
              </React.Fragment>
            )) : <Text style={styles.authorLink}>Unknown Author</Text>}
            <Text style={styles.authorYear}>· {paper.year}</Text>
          </View>
        </View>

        <Text style={styles.storyBody}>
          {hasStory ? paper.storyContent : paper.abstract || 'No summary available.'}
        </Text>

        <View style={styles.actionsRow}>
          <BookmarkButton paper={paper} style={styles.actionBtnPrimary} iconSize={20} color="#fff" />
          <TouchableOpacity
            style={styles.actionBtnSecondary}
            onPress={() => navigation.navigate('PaperDetail', { paperId: paper.id })}
          >
            <Text style={styles.actionBtnTextDark}>Read Full PDF</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Research Mode Panel
// ─────────────────────────────────────────────────────────────────────────────
function ResearchPanel({ paper, containerHeight, onAuthorPress, onJournalPress }) {
  const navigation = useNavigation();
  const hasSections = Array.isArray(paper.researchSections) && paper.researchSections.length > 0;

  const apa = `${paper.authors} (${paper.year}). ${paper.title}. ${paper.journal}.`;
  
  // Create MLA approximation
  const authorParts = (paper.authors || '').split(',');
  const mlaAuthor = authorParts.length > 0 ? `${authorParts[0]}, et al.` : 'Unknown';
  const mla = `${mlaAuthor} "${paper.title}." ${paper.journal || 'Journal'} (${paper.year}).`;

  const handleJournalPress = () => {
    if (onJournalPress) onJournalPress(paper);
  };

  return (
    <View style={[styles.panel, { width: SCREEN_WIDTH, height: containerHeight }]}>
      <ScrollView style={styles.researchScroll} showsVerticalScrollIndicator={false} nestedScrollEnabled={true}>
        
        {/* Header */}
        <View style={styles.researchHeader}>
          <View style={styles.modeLabel}>
            <MaterialIcons name="science" size={14} color={STITCH.primary} />
            <Text style={styles.modeLabelText}>Research Mode</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialIcons name="chevron-left" size={16} color={STITCH.secondary} />
            <Text style={{ fontSize: 12, color: STITCH.secondary, fontWeight: '600' }}>Story</Text>
          </View>
        </View>

        {/* Paper Metadata */}
        <Text style={styles.researchTitle}>{paper.title}</Text>
        
        <View style={styles.metadataBlock}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {paper.authors ? paper.authors.split(',').map((authorName, index, array) => (
              <React.Fragment key={index}>
                <TouchableOpacity onPress={() => onAuthorPress(authorName, paper)} activeOpacity={0.6}>
                  <Text style={styles.metaAuthor}>{authorName.trim()}</Text>
                </TouchableOpacity>
                {index < array.length - 1 && <Text style={styles.metaAuthor}>, </Text>}
              </React.Fragment>
            )) : <Text style={styles.metaAuthor}>Unknown Author</Text>}
          </View>
          <TouchableOpacity onPress={handleJournalPress} activeOpacity={0.6} style={{ marginTop: 4 }}>
            <Text style={styles.metaJournal}>{paper.journal} • {paper.year}</Text>
          </TouchableOpacity>
          {paper.doi ? <Text style={styles.metaDoi}>DOI: {paper.doi}</Text> : null}
        </View>

        {/* Research Sections - Layered Cards */}
        <View style={styles.sectionsContainer}>
          {hasSections ? (
            paper.researchSections.map((section, idx) => (
              <View key={`${section.title}-${idx}`} style={styles.researchSectionCard}>
                <Text style={styles.researchSectionTitle}>{section.title}</Text>
                <Text style={styles.researchSectionBody}>{section.content}</Text>
              </View>
            ))
          ) : (
            <View style={styles.researchSectionCard}>
              <Text style={styles.researchSectionTitle}>Abstract</Text>
              <Text style={styles.researchSectionBody}>
                {paper.fullAbstract || paper.abstract || 'No content available.'}
              </Text>
            </View>
          )}
        </View>

        {/* --- CITATIONS & EXPORTS SECTION --- */}
        <View style={styles.exportSection}>
          
          {/* Quick Citations */}
          <View style={styles.exportHeader}>
            <Feather name="copy" size={18} color={STITCH.primary} />
            <Text style={styles.exportTitle}>Quick Citations</Text>
          </View>

          <View style={styles.citationCard}>
            <Text style={styles.citationType}>APA</Text>
            <Text style={styles.citationText}>{apa}</Text>
          </View>
          <View style={styles.citationCard}>
            <Text style={styles.citationType}>MLA</Text>
            <Text style={styles.citationText}>{mla}</Text>
          </View>

          {/* Export & Reference Managers */}
          <View style={[styles.exportHeader, { marginTop: 24 }]}>
            <MaterialIcons name="library-books" size={18} color={STITCH.primary} />
            <Text style={styles.exportTitle}>Export & Reference</Text>
          </View>

          <TouchableOpacity style={styles.exportButtonRow} onPress={() => exportCitation(paper, 'BibTeX')}>
            <Text style={styles.exportButtonText}>Export to BibTeX</Text>
            <Feather name="download" size={18} color={STITCH.secondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportButtonRow} onPress={() => exportCitation(paper, 'Mendeley')}>
            <Text style={styles.exportButtonText}>Add to Mendeley</Text>
            <Feather name="plus-square" size={18} color={STITCH.secondary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportButtonRow} onPress={() => exportCitation(paper, 'Zotero')}>
            <Text style={styles.exportButtonText}>Add to Zotero</Text>
            <Feather name="plus-square" size={18} color={STITCH.secondary} />
          </TouchableOpacity>

        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Single Paper Row (horizontal pager: Story | Research)
// ─────────────────────────────────────────────────────────────────────────────
function PaperRow({ paper, containerHeight, onAuthorPress, onJournalPress }) {
  const panels = [
    { key: 'story', type: 'story' },
    { key: 'research', type: 'research' },
  ];

  const renderPanel = ({ item }) => {
    if (item.type === 'story') {
      return <StoryPanel paper={paper} containerHeight={containerHeight} onAuthorPress={onAuthorPress} />;
    }
    return <ResearchPanel paper={paper} containerHeight={containerHeight} onAuthorPress={onAuthorPress} onJournalPress={onJournalPress} />;
  };

  return (
    <View style={{ height: containerHeight, width: SCREEN_WIDTH }}>
      <FlatList
        data={panels}
        keyExtractor={(item) => item.key}
        renderItem={renderPanel}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        nestedScrollEnabled={true}
        scrollEnabled={true}
      />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SwipePager (exported default)
// ─────────────────────────────────────────────────────────────────────────────
import { Animated } from 'react-native';

export default function SwipePager({ papers }) {
  const navigation = useNavigation();
  const [containerHeight, setContainerHeight] = useState(1);
  const scrollY = useRef(new Animated.Value(0)).current;

  const handleAuthorPress = useCallback(
    (authorName, paper) => {
      navigation.navigate('ResearcherProfile', { 
        authorId: null,
        authorName: authorName.trim()
      });
    },
    [navigation]
  );

  const handleJournalPress = useCallback(
    (paper) => {
      if (!paper.journal) return;
      navigation.navigate('JournalProfile', { journalName: paper.journal });
    },
    [navigation]
  );

  const renderItem = useCallback(
    ({ item, index }) => {
      if (containerHeight <= 1) return null;

      const translateY = scrollY.interpolate({
        inputRange: [
          (index - 1) * containerHeight,
          index * containerHeight,
          (index + 1) * containerHeight
        ],
        outputRange: [0, 0, containerHeight],
        extrapolate: 'clamp',
      });

      const scale = scrollY.interpolate({
        inputRange: [
          (index - 1) * containerHeight,
          index * containerHeight,
          (index + 1) * containerHeight
        ],
        outputRange: [1, 1, 0.95],
        extrapolate: 'clamp',
      });

      const opacity = scrollY.interpolate({
        inputRange: [
          (index - 1) * containerHeight,
          index * containerHeight,
          (index + 1) * containerHeight
        ],
        outputRange: [1, 1, 0.6],
        extrapolate: 'clamp',
      });

      return (
        <Animated.View style={{ 
          height: containerHeight, 
          width: SCREEN_WIDTH, 
          transform: [{ translateY }, { scale }],
          opacity,
          zIndex: index // Ensure natural z-index ordering
        }}>
          <PaperRow
            paper={item}
            containerHeight={containerHeight}
            onAuthorPress={handleAuthorPress}
            onJournalPress={handleJournalPress}
          />
        </Animated.View>
      );
    },
    [containerHeight, handleAuthorPress, handleJournalPress]
  );

  if (!papers || papers.length === 0) {
    return (
      <View style={[styles.container, styles.empty]}>
        <MaterialIcons name="article" size={48} color={STITCH.secondary} />
        <Text style={styles.emptyText}>No papers available</Text>
      </View>
    );
  }

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) setContainerHeight(h);
      }}
    >
      {containerHeight > 1 && (
        <Animated.FlatList
          data={papers}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          pagingEnabled={true}
          showsVerticalScrollIndicator={false}
          disableIntervalMomentum={true}
          removeClippedSubviews={false} // Must be false for transforms to work smoothly
          maxToRenderPerBatch={2}
          windowSize={3}
          initialNumToRender={1}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        />
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: STITCH.surface,
  },
  empty: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    color: STITCH.secondary,
  },
  panel: {
    backgroundColor: STITCH.surface,
  },

  // Hero Image
  heroContainer: {
    height: '28%',
    width: '100%',
    position: 'relative',
    backgroundColor: STITCH.surfaceContainerLow,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    backgroundColor: '#e0e3e5',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  tagBadge: {
    position: 'absolute',
    top: 24,
    left: 20,
    backgroundColor: STITCH.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  tagText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  swipeHint: {
    position: 'absolute',
    bottom: 16,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  swipeHintText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
  },

  // Mode Labels
  modeLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  modeLabelText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: STITCH.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Story Content
  storyContentScroll: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  storyHeadline: {
    fontSize: 26,
    fontWeight: '800',
    color: STITCH.onSurface,
    lineHeight: 32,
    marginBottom: 12,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
    paddingRight: 20,
  },
  authorLink: {
    fontSize: 15,
    color: STITCH.primaryContainer,
    fontWeight: '700',
  },
  authorYear: {
    fontSize: 14,
    color: STITCH.secondary,
    fontWeight: '500',
  },
  storyBody: {
    fontSize: 15,
    color: STITCH.onSurfaceVariant,
    lineHeight: 24,
    marginBottom: 20,
    flexShrink: 1, // Ensure it doesn't overflow if space is tight
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionBtnPrimary: {
    backgroundColor: STITCH.primary,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnSecondary: {
    flex: 1,
    backgroundColor: STITCH.surfaceContainerLow,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnTextDark: {
    color: STITCH.onSurface,
    fontWeight: '700',
    fontSize: 14,
  },

  // Research Panel
  researchScroll: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40, // More top padding since no hero image
  },
  researchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  researchTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: STITCH.primary,
    lineHeight: 32,
    marginBottom: 16,
  },
  metadataBlock: {
    marginBottom: 32,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: STITCH.primaryContainer,
  },
  metaAuthor: {
    fontSize: 15,
    fontWeight: '700',
    color: STITCH.primaryContainer,
  },
  metaJournal: {
    fontSize: 14,
    color: STITCH.secondary,
    fontWeight: '600',
  },
  metaDoi: {
    fontSize: 12,
    color: STITCH.onSurfaceVariant,
    marginTop: 8,
  },
  sectionsContainer: {
    backgroundColor: STITCH.surfaceContainerLow,
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  researchSectionCard: {
    backgroundColor: STITCH.surfaceContainerLowest,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#191c1e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  researchSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: STITCH.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  researchSectionBody: {
    fontSize: 15,
    color: STITCH.onSurface,
    lineHeight: 24,
  },

  // Citations & Exports
  exportSection: {
    marginTop: 40,
    marginBottom: 20,
  },
  exportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  exportTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: STITCH.primary,
  },
  citationCard: {
    backgroundColor: STITCH.surfaceContainerLowest,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: STITCH.outlineVariant,
    padding: 16,
    marginBottom: 12,
  },
  citationType: {
    fontSize: 12,
    fontWeight: '800',
    color: STITCH.primaryContainer,
    marginBottom: 8,
    letterSpacing: 1,
  },
  citationText: {
    fontSize: 14,
    color: STITCH.onSurfaceVariant,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  exportButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: STITCH.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: STITCH.outlineVariant,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  exportButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: STITCH.onSurface,
  },
});
