import RecipeCard from '@/components/RecipeCard';
import { CATEGORIES, Category, getCategoryById } from '@/lib/categories';
import { getAllRecipes, Recipe, searchRecipes } from '@/lib/db';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const ALL_ID = '__all__';

export default function HomeScreen() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_ID);
  const [searchQuery, setSearchQuery] = useState('');

  // Reload recipes whenever screen is focused
  useFocusEffect(
    useCallback(() => {
      loadRecipes();
    }, [selectedCategory, searchQuery])
  );

  async function loadRecipes() {
    if (searchQuery.trim()) {
      const results = await searchRecipes(searchQuery.trim());
      setRecipes(results);
    } else if (selectedCategory === ALL_ID) {
      const all = await getAllRecipes();
      setRecipes(all);
    } else {
      const { getRecipesByCategory } = await import('@/lib/db');
      const filtered = await getRecipesByCategory(selectedCategory);
      setRecipes(filtered);
    }
  }

  const categoriesWithAll = [
    { id: ALL_ID, name: 'הכל', emoji: '✨', color: '#FF6B35' } as Category,
    ...CATEGORIES,
  ];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>המתכונים שלי</Text>
        <Pressable style={styles.settingsBtn} onPress={() => router.push('/settings')}>
          <Text style={{ fontSize: 22 }}>⚙️</Text>
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.search}
          placeholder="חפש מתכון..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          textAlign="right"
          clearButtonMode="while-editing"
        />
      </View>

      {/* Category chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScroll}
        style={styles.chipRow}
      >
        {categoriesWithAll.map(cat => {
          const active = selectedCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => { setSelectedCategory(cat.id); setSearchQuery(''); }}
              style={[
                styles.chip,
                active && { backgroundColor: cat.color, borderColor: cat.color },
              ]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat.emoji} {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Recipe grid */}
      {recipes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🍽️</Text>
          <Text style={styles.emptyText}>
            {searchQuery ? 'לא נמצאו מתכונים' : 'עדיין אין מתכונים\nלחץ + כדי להוסיף'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={r => String(r.id)}
          numColumns={2}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => <RecipeCard recipe={item} />}
        />
      )}

      {/* FAB */}
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85, transform: [{ scale: 0.95 }] }]}
        onPress={() => router.push('/add-recipe')}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f8' },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: { fontSize: 26, fontWeight: '800', color: '#1a1a1a' },
  settingsBtn: { padding: 4 },
  searchContainer: { paddingHorizontal: 16, paddingVertical: 6 },
  search: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  chipRow: { maxHeight: 52 },
  chipScroll: { paddingHorizontal: 14, paddingVertical: 8, gap: 8 },
  chip: {
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ddd',
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  chipText: { fontSize: 13, color: '#555', fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  grid: { padding: 10, paddingBottom: 100 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyEmoji: { fontSize: 64 },
  emptyText: { fontSize: 16, color: '#aaa', textAlign: 'center', lineHeight: 24 },
  fab: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF6B35',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B35',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabText: { fontSize: 30, color: '#fff', fontWeight: '300', lineHeight: 34 },
});
