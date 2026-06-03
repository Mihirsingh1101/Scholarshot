import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';
import { colors } from '../theme/colors';

export default function BookmarkButton({ paper, style, iconSize = 24 }) {
  const { isBookmarked, toggleBookmark } = useAppContext();
  const bookmarked = isBookmarked(paper.id);

  return (
    <TouchableOpacity 
      style={[styles.button, style, bookmarked && styles.buttonActive]} 
      onPress={() => toggleBookmark(paper.id)}
      activeOpacity={0.7}
    >
      <MaterialIcons 
        name={bookmarked ? "bookmark" : "bookmark-border"} 
        size={iconSize} 
        color={bookmarked ? colors.primary : colors.secondary} 
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    backgroundColor: colors.gray50,
  }
});
