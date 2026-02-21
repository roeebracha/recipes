import LoadingOverlay from '@/components/LoadingOverlay';
import { getCategoryById } from '@/lib/categories';
import { generateShoppingList, initClaude } from '@/lib/claude';
import {
  addShoppingItems,
  createShoppingList,
  deleteRecipe,
  getRecipeById,
  Recipe,
} from '@/lib/db';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) loadRecipe(Number(id));
  }, [id]);

  async function loadRecipe(recipeId: number) {
    const r = await getRecipeById(recipeId);
    setRecipe(r);
  }

  async function handleDelete() {
    Alert.alert('מחיקת מתכון', 'האם למחוק את המתכון? פעולה זו אינה ניתנת לביטול.', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          if (!recipe) return;
          await deleteRecipe(recipe.id);
          router.back();
        },
      },
    ]);
  }

  async function handleAddToShoppingList() {
    if (!recipe) return;

    try {
      const apiKey = await AsyncStorage.getItem('anthropic_api_key');
      if (!apiKey) {
        Alert.alert('מפתח API חסר', 'הגדר מפתח Anthropic API בהגדרות.', [
          { text: 'ביטול', style: 'cancel' },
          { text: 'הגדרות', onPress: () => router.push('/settings') },
        ]);
        return;
      }

      initClaude(apiKey);
      setLoading(true);

      const groups = await generateShoppingList([
        { title: recipe.title, ingredients: recipe.ingredients, servings: recipe.servings },
      ]);

      const listId = await createShoppingList(`קניות: ${recipe.title}`);
      const flatItems = groups.flatMap(g =>
        g.items.map(item => ({
          name: item.name,
          amount: item.amount,
          unit: item.unit,
          group: g.name,
        }))
      );
      await addShoppingItems(listId, flatItems);

      Alert.alert('✓ נוסף לרשימת הקניות', `רשימה "${recipe.title}" נוצרה`, [
        { text: 'אישור' },
        { text: 'עבור לקניות', onPress: () => router.push('/(tabs)/shopping') },
      ]);
    } catch (err: any) {
      Alert.alert('שגיאה', err.message ?? 'נסה שנית');
    } finally {
      setLoading(false);
    }
  }

  if (!recipe) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={{ textAlign: 'center', marginTop: 40, color: '#aaa' }}>טוען...</Text>
      </SafeAreaView>
    );
  }

  const category = getCategoryById(recipe.category);

  return (
    <SafeAreaView style={styles.safe}>
      {loading && <LoadingOverlay message="מכין רשימת קניות..." />}

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero image */}
        {recipe.image_uri ? (
          <Image source={{ uri: recipe.image_uri }} style={styles.hero} />
        ) : (
          <View style={[styles.heroPlaceholder, { backgroundColor: category.color + '33' }]}>
            <Text style={{ fontSize: 72 }}>{category.emoji}</Text>
          </View>
        )}

        {/* Back button */}
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>‹</Text>
        </Pressable>

        {/* Content */}
        <View style={styles.content}>
          {/* Title & meta */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Pressable onPress={handleDelete} style={styles.deleteBtn}>
              <Text style={{ fontSize: 20 }}>🗑</Text>
            </Pressable>
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.badge, { backgroundColor: category.color + '22' }]}>
              <Text style={[styles.badgeText, { color: category.color }]}>
                {category.emoji} {category.name}
              </Text>
            </View>
            <Text style={styles.metaText}>👤 {recipe.servings} מנות</Text>
            <Text style={styles.metaText}>🥄 {recipe.ingredients.length} מרכיבים</Text>
          </View>

          {/* Shopping list button */}
          <Pressable style={styles.shoppingBtn} onPress={handleAddToShoppingList}>
            <Text style={styles.shoppingBtnText}>🛒  הוסף לרשימת קניות</Text>
          </Pressable>

          {/* Ingredients */}
          <Section title="מרכיבים" />
          <View style={styles.card}>
            {recipe.ingredients.map((ing, i) => (
              <View key={i} style={[styles.ingredientRow, i > 0 && styles.ingredientBorder]}>
                <Text style={styles.ingredientName}>{ing.name}</Text>
                <Text style={styles.ingredientAmount}>
                  {ing.amount} {ing.unit}
                </Text>
              </View>
            ))}
          </View>

          {/* Instructions */}
          {recipe.instructions ? (
            <>
              <Section title="הוראות הכנה" />
              <View style={styles.card}>
                <Text style={styles.instructions}>{recipe.instructions}</Text>
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f8' },
  scroll: { paddingBottom: 40 },
  hero: { width: '100%', height: 260, resizeMode: 'cover' },
  heroPlaceholder: {
    width: '100%',
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    position: 'absolute',
    top: 12,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  backBtnText: { fontSize: 28, color: '#1a1a1a', lineHeight: 34 },
  content: { padding: 20 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 26,
    fontWeight: '800',
    color: '#1a1a1a',
    textAlign: 'right',
    lineHeight: 32,
  },
  deleteBtn: {
    padding: 4,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  badge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 13, fontWeight: '700' },
  metaText: { fontSize: 14, color: '#888' },
  shoppingBtn: {
    backgroundColor: '#4CAF50',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#4CAF50',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  shoppingBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a1a',
    textAlign: 'right',
    marginBottom: 10,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  ingredientBorder: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  ingredientName: { fontSize: 15, color: '#1a1a1a', flex: 1, textAlign: 'right' },
  ingredientAmount: { fontSize: 14, color: '#FF6B35', fontWeight: '700', marginLeft: 12 },
  instructions: {
    fontSize: 15,
    color: '#333',
    lineHeight: 24,
    textAlign: 'right',
  },
});
