/**
 * ResearcherProfileScreen
 *
 * Shows a full researcher profile accessed by tapping an author name
 * in any paper card (Story or Research mode).
 *
 * Route params:
 *   authorId: string  — key into mockAuthors
 *
 * Sections:
 *  • Avatar + name + institution + verified badge
 *  • Stats (citations, h-index, papers)
 *  • Citation sparkline (simple bar chart, no external lib)
 *  • Bio
 *  • Publications list
 *  • Co-authors list
 *
 * Edge-cases:
 *  - authorId missing → show "Author Unknown" gracefully
 *  - avatar load error → fallback initials avatar
 *  - empty publications / coAuthors → section hidden
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuthorDetails } from '../services/api';
import { colors } from '../theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BAR_CHART_HEIGHT = 60;

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function formatNumber(n) {
  if (!n && n !== 0) return '—';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// ─────────────────────────────────────────────────────────────────────────────
// Citation sparkline (pure RN, no SVG lib needed)
// ─────────────────────────────────────────────────────────────────────────────
function CitationChart({ data }) {
  if (!Array.isArray(data) || data.length === 0) return null;

  const max = Math.max(...data.map((d) => d.count), 1);
  const barWidth = Math.floor(
    (SCREEN_WIDTH - 80) / data.length - 6 // 80=padding, 6=gap
  );

  return (
    <View style={chartStyles.container}>
      <Text style={chartStyles.label}>Citations Over Time</Text>
      <View style={chartStyles.bars}>
        {data.map((d) => {
          const barH = Math.max(4, Math.round((d.count / max) * BAR_CHART_HEIGHT));
          return (
            <View key={d.year} style={chartStyles.barGroup}>
              <Text style={chartStyles.barValue}>{formatNumber(d.count)}</Text>
              <View
                style={[
                  chartStyles.bar,
                  { height: barH, width: barWidth, maxWidth: 40 },
                ]}
              />
              <Text style={chartStyles.barYear}>{d.year.slice(-2)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const chartStyles = StyleSheet.create({
  container: {
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.textDark,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: BAR_CHART_HEIGHT + 36,
  },
  barGroup: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  bar: {
    backgroundColor: colors.primary,
    borderRadius: 4,
    opacity: 0.85,
  },
  barValue: {
    fontSize: 9,
    color: colors.secondary,
    marginBottom: 3,
  },
  barYear: {
    fontSize: 10,
    color: colors.secondary,
    marginTop: 4,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Avatar with fallback initials
// ─────────────────────────────────────────────────────────────────────────────
function Avatar({ uri, name, size = 90 }) {
  const [error, setError] = useState(false);

  if (!uri || error) {
    const initials = (name || '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');

    return (
      <View
        style={[
          avatarStyles.fallback,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        <Text style={[avatarStyles.initials, { fontSize: size * 0.35 }]}>
          {initials}
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      onError={() => setError(true)}
    />
  );
}

const avatarStyles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────
export default function ResearcherProfileScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const authorId = route?.params?.authorId;
  const authorName = route?.params?.authorName;

  const [author, setAuthor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!authorId && !authorName) {
        setFetchError(true);
        setLoading(false);
        return;
      }

      try {
        const data = await getAuthorDetails(authorId, authorName);
        if (!cancelled) {
          if (data) {
            setAuthor(data);
          } else {
            setFetchError(true);
          }
        }
      } catch (e) {
        console.error('Error fetching author details:', e);
        if (!cancelled) setFetchError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [authorId, authorName]);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ── Error / not found state ────────────────────────────────────────────────
  if (fetchError || !author) {
    return (
      <View style={[styles.container, styles.center]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
        <MaterialIcons name="person-off" size={56} color={colors.secondary} style={{ marginTop: 80 }} />
        <Text style={styles.errorTitle}>Author Not Found</Text>
        <Text style={styles.errorSub}>
          Profile information is not available for this author.
        </Text>
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <Text style={styles.backLinkText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Full profile ───────────────────────────────────────────────────────────
  const { name, title, institution, avatarUrl, verified, bio, stats, coAuthors, publications, citationsByYear } = author;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Researcher Profile
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {/* ── Hero card ─────────────────────────────────────────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrapper}>
            <Avatar uri={avatarUrl} name={name} size={90} />
            {verified && (
              <View style={styles.verifiedBadge}>
                <MaterialIcons name="verified" size={18} color="#1a73e8" />
              </View>
            )}
          </View>

          <Text style={styles.authorName}>{name}</Text>

          {verified && (
            <View style={styles.verifiedRow}>
              <MaterialIcons name="verified" size={13} color="#1a73e8" />
              <Text style={styles.verifiedText}>Verified Researcher</Text>
            </View>
          )}

          <Text style={styles.authorTitle}>{title}</Text>
          <Text style={styles.authorInstitution}>{institution}</Text>
        </View>

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        {stats && (
          <View style={styles.statsRow}>
            <StatBox label="Citations" value={formatNumber(stats.citations)} />
            <View style={styles.statDivider} />
            <StatBox label="h-index" value={stats.hIndex ?? '—'} />
            <View style={styles.statDivider} />
            <StatBox label="Papers" value={stats.papers ?? '—'} />
          </View>
        )}

        <View style={styles.sectionContainer}>
          {/* ── Citation chart ──────────────────────────────────────────── */}
          {Array.isArray(citationsByYear) && citationsByYear.length > 0 && (
            <CitationChart data={citationsByYear} />
          )}

          {/* ── Bio ─────────────────────────────────────────────────────── */}
          {bio ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.bioText}>{bio}</Text>
            </View>
          ) : null}

          {/* ── Publications ────────────────────────────────────────────── */}
          {Array.isArray(publications) && publications.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Publications</Text>
              {publications.map((pub, idx) => (
                <View
                  key={`${pub.title}-${idx}`}
                  style={[
                    styles.pubCard,
                    idx === publications.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <Text style={styles.pubTitle} numberOfLines={2}>
                    {pub.title}
                  </Text>
                  <View style={styles.pubMeta}>
                    <Text style={styles.pubMetaText}>
                      {pub.journal} · {pub.year}
                    </Text>
                    {pub.citations != null && (
                      <View style={styles.citePill}>
                        <MaterialIcons name="format-quote" size={11} color={colors.primary} />
                        <Text style={styles.citeCount}>{formatNumber(pub.citations)}</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* ── Co-authors ──────────────────────────────────────────────── */}
          {Array.isArray(coAuthors) && coAuthors.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Co-Authors</Text>
              <View style={styles.coAuthorsGrid}>
                {coAuthors.map((ca, idx) => (
                  <View key={`${ca.name}-${idx}`} style={styles.coAuthorCard}>
                    <Avatar uri={ca.avatarUrl} name={ca.name} size={44} />
                    <Text style={styles.coAuthorName} numberOfLines={1}>
                      {ca.name}
                    </Text>
                    <Text style={styles.coAuthorInst} numberOfLines={1}>
                      {ca.institution}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ── StatBox sub-component ─────────────────────────────────────────────────────
function StatBox({ label, value }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
  },

  // Header
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textDark,
    marginHorizontal: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Hero
  heroCard: {
    backgroundColor: colors.white,
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 1,
  },
  authorName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.textDark,
    textAlign: 'center',
    marginBottom: 4,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  verifiedText: {
    fontSize: 12,
    color: '#1a73e8',
    fontWeight: '600',
  },
  authorTitle: {
    fontSize: 14,
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 2,
  },
  authorInstitution: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    marginTop: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statDivider: {
    width: 1,
    height: '70%',
    backgroundColor: colors.border,
    alignSelf: 'center',
  },

  // Sections
  sectionContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.textDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 14,
  },

  // Bio
  bioText: {
    fontSize: 14,
    color: colors.secondary,
    lineHeight: 22,
  },

  // Publications
  pubCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pubTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textDark,
    marginBottom: 5,
    lineHeight: 20,
  },
  pubMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pubMetaText: {
    fontSize: 12,
    color: colors.secondary,
    flex: 1,
  },
  citePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.gray100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  citeCount: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },

  // Co-authors
  coAuthorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  coAuthorCard: {
    alignItems: 'center',
    width: (SCREEN_WIDTH - 40 - 36) / 3, // 3 columns, 20px padding each side, 2 gaps of 12
    padding: 8,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  coAuthorName: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textDark,
    textAlign: 'center',
    marginTop: 6,
  },
  coAuthorInst: {
    fontSize: 10,
    color: colors.secondary,
    textAlign: 'center',
    marginTop: 2,
  },

  // Error state
  errorTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.textDark,
    marginTop: 16,
  },
  errorSub: {
    fontSize: 14,
    color: colors.secondary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  backLink: {
    marginTop: 24,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  backLinkText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
