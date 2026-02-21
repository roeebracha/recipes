import {
  deleteShoppingList,
  getShoppingListWithItems,
  getShoppingLists,
  ShoppingItem,
  ShoppingList,
  toggleShoppingItem,
} from '@/lib/db';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function ShoppingScreen() {
  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [selectedList, setSelectedList] = useState<ShoppingList | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadLists();
    }, [])
  );

  async function loadLists() {
    const all = await getShoppingLists();
    setLists(all);
    if (all.length > 0) {
      // Auto-select most recent list
      const withItems = await getShoppingListWithItems(all[0].id);
      setSelectedList(withItems);
    } else {
      setSelectedList(null);
    }
  }

  async function selectList(listId: number) {
    const withItems = await getShoppingListWithItems(listId);
    setSelectedList(withItems);
  }

  async function handleToggle(item: ShoppingItem) {
    await toggleShoppingItem(item.id, !item.checked);
    if (selectedList) {
      const updated = await getShoppingListWithItems(selectedList.id);
      setSelectedList(updated);
    }
  }

  async function handleDelete(listId: number) {
    Alert.alert('מחיקת רשימה', 'האם למחוק את הרשימה?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          await deleteShoppingList(listId);
          await loadLists();
        },
      },
    ]);
  }

  // Build sections from items grouped by group_name
  const sections = selectedList?.items
    ? buildSections(selectedList.items)
    : [];

  const checkedCount = selectedList?.items?.filter(i => i.checked).length ?? 0;
  const totalCount = selectedList?.items?.length ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>רשימת קניות</Text>
      </View>

      {lists.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyText}>אין רשימות קניות עדיין</Text>
          <Text style={styles.emptySub}>פתח מתכון ולחץ "הוסף לרשימת קניות"</Text>
          <Pressable style={styles.goBtn} onPress={() => router.push('/(tabs)')}>
            <Text style={styles.goBtnText}>לדף המתכונים</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* List selector */}
          <FlatList
            data={lists}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listSelector}
            keyExtractor={l => String(l.id)}
            renderItem={({ item }) => {
              const active = selectedList?.id === item.id;
              return (
                <Pressable
                  style={[styles.listChip, active && styles.listChipActive]}
                  onPress={() => selectList(item.id)}
                  onLongPress={() => handleDelete(item.id)}
                >
                  <Text style={[styles.listChipText, active && styles.listChipTextActive]}>
                    {item.name}
                  </Text>
                </Pressable>
              );
            }}
          />

          {/* Progress bar */}
          {selectedList && totalCount > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${(checkedCount / totalCount) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {checkedCount} / {totalCount} פריטים
              </Text>
            </View>
          )}

          {/* Items list */}
          {sections.length > 0 ? (
            <SectionList
              sections={sections}
              keyExtractor={item => String(item.id)}
              contentContainerStyle={styles.itemList}
              stickySectionHeadersEnabled={false}
              renderSectionHeader={({ section }) => (
                <Text style={styles.groupHeader}>{section.title}</Text>
              )}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.itemRow, item.checked && styles.itemChecked]}
                  onPress={() => handleToggle(item)}
                >
                  <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                    {item.checked && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                    {item.ingredient_name}
                  </Text>
                  <Text style={styles.itemAmount}>
                    {item.amount} {item.unit}
                  </Text>
                </Pressable>
              )}
            />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>הרשימה ריקה</Text>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

function buildSections(items: ShoppingItem[]) {
  const groups: Record<string, ShoppingItem[]> = {};
  for (const item of items) {
    if (!groups[item.group_name]) groups[item.group_name] = [];
    groups[item.group_name].push(item);
  }
  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f8' },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
    flexDirection: 'row-reverse',
  },
  title: { fontSize: 26, fontWeight: '800', color: '#1a1a1a' },

  listSelector: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  listChip: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#ddd',
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: '#fff',
    marginRight: 8,
    maxWidth: 220,
  },
  listChipActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  listChipText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '500',
  },
  listChipTextActive: { color: '#fff', fontWeight: '700' },

  progressContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 4,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#aaa',
    textAlign: 'right',
  },

  itemList: { padding: 12, paddingBottom: 40 },
  groupHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#888',
    textAlign: 'right',
    paddingVertical: 8,
    paddingHorizontal: 4,
    textTransform: 'uppercase',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 6,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    gap: 10,
  },
  itemChecked: { opacity: 0.5 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  itemName: {
    flex: 1,
    fontSize: 15,
    color: '#1a1a1a',
    textAlign: 'right',
  },
  itemNameChecked: { textDecorationLine: 'line-through', color: '#aaa' },
  itemAmount: {
    fontSize: 14,
    color: '#FF6B35',
    fontWeight: '700',
    minWidth: 60,
    textAlign: 'right',
  },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  emptyEmoji: { fontSize: 64 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#333', textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#aaa', textAlign: 'center' },
  goBtn: {
    marginTop: 8,
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  goBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
