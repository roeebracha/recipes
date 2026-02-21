import LoadingOverlay from '@/components/LoadingOverlay';
import { CATEGORIES } from '@/lib/categories';
import { analyzeRecipeImage, initClaude } from '@/lib/claude';
import { insertRecipe } from '@/lib/db';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ingredient } from '@/lib/db';

interface FormState {
  title: string;
  category: string;
  servings: string;
  ingredients: Ingredient[];
  instructions: string;
  imageUri: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  category: 'other',
  servings: '4',
  ingredients: [],
  instructions: '',
  imageUri: '',
};

export default function AddRecipeScreen() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [analysed, setAnalysed] = useState(false);

  async function pickImage(fromCamera: boolean) {
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.85,
        });

    if (result.canceled || !result.assets[0]) return;

    const uri = result.assets[0].uri;
    setForm(f => ({ ...f, imageUri: uri }));
    await runAnalysis(uri);
  }

  async function runAnalysis(uri: string) {
    try {
      // Get API key from storage
      const apiKey = await AsyncStorage.getItem('anthropic_api_key');
      if (!apiKey) {
        Alert.alert('מפתח API חסר', 'הגדר מפתח Anthropic API בהגדרות לפני ניתוח תמונות.', [
          { text: 'לביטול', style: 'cancel' },
          { text: 'הגדרות', onPress: () => router.push('/settings') },
        ]);
        return;
      }

      initClaude(apiKey);
      setLoading(true);

      const analysis = await analyzeRecipeImage(uri);
      setForm(f => ({
        ...f,
        title: analysis.title,
        category: analysis.category,
        servings: String(analysis.servings),
        ingredients: analysis.ingredients,
        instructions: analysis.instructions,
      }));
      setAnalysed(true);
    } catch (err: any) {
      Alert.alert('שגיאה בניתוח', err.message ?? 'ניסה שנית');
    } finally {
      setLoading(false);
    }
  }

  async function saveRecipe() {
    if (!form.title.trim()) {
      Alert.alert('שגיאה', 'נא להזין שם מתכון');
      return;
    }
    if (form.ingredients.length === 0) {
      Alert.alert('שגיאה', 'נא להזין לפחות מרכיב אחד');
      return;
    }
    await insertRecipe({
      title: form.title.trim(),
      category: form.category,
      image_uri: form.imageUri,
      ingredients: form.ingredients,
      instructions: form.instructions,
      servings: parseInt(form.servings) || 4,
    });
    router.back();
  }

  function addIngredient() {
    setForm(f => ({
      ...f,
      ingredients: [...f.ingredients, { name: '', amount: '', unit: '' }],
    }));
  }

  function updateIngredient(index: number, field: keyof Ingredient, value: string) {
    setForm(f => {
      const updated = [...f.ingredients];
      updated[index] = { ...updated[index], [field]: value };
      return { ...f, ingredients: updated };
    });
  }

  function removeIngredient(index: number) {
    setForm(f => ({
      ...f,
      ingredients: f.ingredients.filter((_, i) => i !== index),
    }));
  }

  return (
    <SafeAreaView style={styles.safe}>
      {loading && <LoadingOverlay message="מנתח את המתכון..." />}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backText}>✕</Text>
            </Pressable>
            <Text style={styles.headerTitle}>מתכון חדש</Text>
            <Pressable onPress={saveRecipe} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>שמור</Text>
            </Pressable>
          </View>

          {/* Image picker */}
          <View style={styles.imageSection}>
            {form.imageUri ? (
              <Pressable onPress={() => pickImage(false)}>
                <Image source={{ uri: form.imageUri }} style={styles.previewImage} />
                <View style={styles.changePhotoOverlay}>
                  <Text style={styles.changePhotoText}>החלף תמונה</Text>
                </View>
              </Pressable>
            ) : (
              <View style={styles.imagePlaceholder}>
                <Text style={styles.cameraEmoji}>📸</Text>
                <Text style={styles.imagePlaceholderText}>צלם את המתכון</Text>
                <Text style={styles.imagePlaceholderSub}>Claude יחלץ את הפרטים אוטומטית</Text>
                <View style={styles.imageButtons}>
                  <Pressable style={styles.imageBtn} onPress={() => pickImage(true)}>
                    <Text style={styles.imageBtnText}>📷  מצלמה</Text>
                  </Pressable>
                  <Pressable style={[styles.imageBtn, styles.imageBtnSecondary]} onPress={() => pickImage(false)}>
                    <Text style={[styles.imageBtnText, { color: '#FF6B35' }]}>🖼  גלריה</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* Form fields (show even without image, for manual entry) */}
          <View style={styles.form}>
            <Label text="שם המתכון" />
            <TextInput
              style={styles.input}
              value={form.title}
              onChangeText={v => setForm(f => ({ ...f, title: v }))}
              placeholder="שם המתכון"
              textAlign="right"
            />

            <Label text="קטגוריה" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catRow}>
              {CATEGORIES.map(cat => {
                const active = form.category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setForm(f => ({ ...f, category: cat.id }))}
                    style={[styles.catChip, active && { backgroundColor: cat.color }]}
                  >
                    <Text style={[styles.catChipText, active && { color: '#fff' }]}>
                      {cat.emoji} {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Label text="כמות מנות" />
            <TextInput
              style={[styles.input, { width: 80 }]}
              value={form.servings}
              onChangeText={v => setForm(f => ({ ...f, servings: v }))}
              keyboardType="number-pad"
              textAlign="center"
            />

            <Label text="מרכיבים" />
            {form.ingredients.map((ing, i) => (
              <View key={i} style={styles.ingredientRow}>
                <Pressable onPress={() => removeIngredient(i)} style={styles.removeBtn}>
                  <Text style={{ color: '#f44', fontSize: 18 }}>−</Text>
                </Pressable>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={ing.name}
                  onChangeText={v => updateIngredient(i, 'name', v)}
                  placeholder="מרכיב"
                  textAlign="right"
                />
                <TextInput
                  style={[styles.input, { width: 60 }]}
                  value={ing.amount}
                  onChangeText={v => updateIngredient(i, 'amount', v)}
                  placeholder="כמות"
                  textAlign="center"
                />
                <TextInput
                  style={[styles.input, { width: 60 }]}
                  value={ing.unit}
                  onChangeText={v => updateIngredient(i, 'unit', v)}
                  placeholder="יחידה"
                  textAlign="center"
                />
              </View>
            ))}
            <Pressable onPress={addIngredient} style={styles.addIngBtn}>
              <Text style={styles.addIngBtnText}>+ הוסף מרכיב</Text>
            </Pressable>

            <Label text="הוראות הכנה" />
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.instructions}
              onChangeText={v => setForm(f => ({ ...f, instructions: v }))}
              placeholder="הוראות הכנה..."
              multiline
              textAlignVertical="top"
              textAlign="right"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f8' },
  scroll: { paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backBtn: { padding: 4 },
  backText: { fontSize: 20, color: '#666' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  saveBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  imageSection: { backgroundColor: '#fff', marginBottom: 12 },
  previewImage: { width: '100%', height: 220, resizeMode: 'cover' },
  changePhotoOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  changePhotoText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 8,
    backgroundColor: '#fff',
  },
  cameraEmoji: { fontSize: 52 },
  imagePlaceholderText: { fontSize: 17, fontWeight: '700', color: '#1a1a1a' },
  imagePlaceholderSub: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },
  imageButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  imageBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  imageBtnSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#FF6B35',
  },
  imageBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  form: { padding: 16, gap: 4 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#555',
    textAlign: 'right',
    marginTop: 12,
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1a1a1a',
  },
  textArea: { height: 120, paddingTop: 12 },
  catRow: { marginBottom: 4 },
  catChip: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#ddd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: '#fff',
  },
  catChipText: { fontSize: 13, color: '#555', fontWeight: '500' },
  ingredientRow: { flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 6 },
  removeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff0f0',
    borderRadius: 8,
  },
  addIngBtn: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  addIngBtnText: { color: '#FF6B35', fontWeight: '700', fontSize: 15 },
});
