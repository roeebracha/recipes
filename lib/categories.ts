export interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: 'pasta',    name: 'פסטה',        emoji: '🍝', color: '#FF6B35' },
  { id: 'salad',    name: 'סלטים',       emoji: '🥗', color: '#4CAF50' },
  { id: 'meat',     name: 'בשרים',       emoji: '🥩', color: '#8B4513' },
  { id: 'chicken',  name: 'עוף',         emoji: '🍗', color: '#FFC107' },
  { id: 'fish',     name: 'דגים',        emoji: '🐟', color: '#2196F3' },
  { id: 'soup',     name: 'מרקים',       emoji: '🍲', color: '#FF9800' },
  { id: 'baking',   name: 'אפייה',       emoji: '🎂', color: '#E91E63' },
  { id: 'dessert',  name: 'קינוחים',     emoji: '🍮', color: '#9C27B0' },
  { id: 'vegan',    name: 'טבעוני',      emoji: '🌱', color: '#00BCD4' },
  { id: 'sandwich', name: 'כריכים',      emoji: '🥪', color: '#795548' },
  { id: 'rice',     name: 'אורז',        emoji: '🍚', color: '#CDDC39' },
  { id: 'other',    name: 'אחר',         emoji: '🍽️', color: '#9E9E9E' },
];

export const CATEGORY_IDS = CATEGORIES.map(c => c.id).join(', ');

export function getCategoryById(id: string): Category {
  return CATEGORIES.find(c => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}
