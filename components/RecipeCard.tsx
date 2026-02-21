import { getCategoryById } from '@/lib/categories';
import { Recipe } from '@/lib/db';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  recipe: Recipe;
}

export default function RecipeCard({ recipe }: Props) {
  const category = getCategoryById(recipe.category);

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => router.push(`/recipe/${recipe.id}`)}
    >
      {recipe.image_uri ? (
        <Image source={{ uri: recipe.image_uri }} style={styles.image} />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: category.color + '33' }]}>
          <Text style={styles.placeholderEmoji}>{category.emoji}</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>{recipe.title}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{category.emoji} {category.name}</Text>
        </View>
        <Text style={styles.meta}>{recipe.ingredients.length} מרכיבים · {recipe.servings} מנות</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    flex: 1,
    margin: 6,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  image: {
    width: '100%',
    height: 130,
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    width: '100%',
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 48,
  },
  info: {
    padding: 10,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1a1a',
    writingDirection: 'rtl',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 12,
    color: '#555',
  },
  meta: {
    fontSize: 12,
    color: '#aaa',
  },
});
