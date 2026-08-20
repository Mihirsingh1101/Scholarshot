import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { getPapersByIds } from '../services/api';
import { colors } from '../theme/colors';

export default function BookmarksScreen({ navigation }) {
  const { bookmarks } = useAppContext();
  const [savedPapers, setSavedPapers] = useState([]);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let cancelled = false;

    const loadBookmarks = async () => {
      if (!bookmarks.length) {
        setSavedPapers([]);
        return;
      }

      try {
        const papers = await getPapersByIds(bookmarks);
        if (!cancelled) {
          setSavedPapers(papers);
        }
      } catch {
        if (!cancelled) setSavedPapers([]);
      }
    };

    loadBookmarks();

    return () => {
      cancelled = true;
    };
  }, [bookmarks]);

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.itemCard}
      onPress={() => navigation.navigate('PaperDetail', { paperId: item.id })}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
      <View style={styles.itemContent}>
        <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.itemAuthors} numberOfLines={1}>{item.authors}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color={colors.secondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Library</Text>
      </View>
      {savedPapers.length === 0 ? (
        <View style={styles.empty}>
          <MaterialIcons name="bookmark-border" size={64} color={colors.gray300} />
          <Text style={styles.emptyText}>No bookmarks yet</Text>
        </View>
      ) : (
        <FlatList
          data={savedPapers}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.backgroundLight },
  header: { height: 60, backgroundColor: colors.white, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.primary },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, color: colors.secondary },
  list: { padding: 16 },
  itemCard: { flexDirection: 'row', backgroundColor: colors.white, padding: 12, borderRadius: 12, marginBottom: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  thumbnail: { width: 60, height: 60, borderRadius: 8, marginRight: 12 },
  itemContent: { flex: 1 },
  itemTitle: { fontSize: 16, fontWeight: 'bold', color: colors.primary, marginBottom: 4 },
  itemAuthors: { fontSize: 14, color: colors.secondary }
});
