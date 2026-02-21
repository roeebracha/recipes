import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const API_KEY_STORAGE = 'anthropic_api_key';

export default function SettingsScreen() {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(API_KEY_STORAGE).then(key => {
      if (key) setApiKey(key);
    });
  }, []);

  async function saveKey() {
    const trimmed = apiKey.trim();
    if (!trimmed.startsWith('sk-ant-')) {
      Alert.alert('מפתח לא תקין', 'מפתח Anthropic API צריך להתחיל ב-"sk-ant-"');
      return;
    }
    await AsyncStorage.setItem(API_KEY_STORAGE, trimmed);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function clearKey() {
    Alert.alert('מחיקת מפתח', 'האם למחוק את מפתח ה-API?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.removeItem(API_KEY_STORAGE);
          setApiKey('');
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>✕</Text>
          </Pressable>
          <Text style={styles.headerTitle}>הגדרות</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.content}>
          {/* API Key section */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>🔑 מפתח Anthropic API</Text>
            <Text style={styles.cardSub}>
              נדרש לניתוח תמונות ויצירת רשימות קניות.{'\n'}
              המפתח נשמר על המכשיר בלבד ולא נשלח לאף שרת.
            </Text>

            <TextInput
              style={styles.keyInput}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="sk-ant-api03-..."
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textAlign="left"
            />

            <View style={styles.btnRow}>
              {apiKey ? (
                <Pressable style={styles.clearBtn} onPress={clearKey}>
                  <Text style={styles.clearBtnText}>מחק מפתח</Text>
                </Pressable>
              ) : null}
              <Pressable
                style={[styles.saveBtn, saved && styles.saveBtnSuccess]}
                onPress={saveKey}
              >
                <Text style={styles.saveBtnText}>{saved ? '✓ נשמר!' : 'שמור'}</Text>
              </Pressable>
            </View>
          </View>

          {/* Info card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>כיצד לקבל מפתח API?</Text>
            <Text style={styles.infoText}>
              1. היכנס לאתר console.anthropic.com{'\n'}
              2. צור חשבון חינמי{'\n'}
              3. לך להגדרות → API Keys{'\n'}
              4. צור מפתח חדש והדבק אותו כאן
            </Text>
          </View>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>עלות שימוש</Text>
            <Text style={styles.infoText}>
              • ניתוח תמונת מתכון: ~0.02${'\n'}
              • יצירת רשימת קניות: ~0.001${'\n'}
              {'\n'}
              ₪ כ-10 שקל מספיקים למאות מתכונים
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f8' },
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
  content: { padding: 20, gap: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  cardTitle: { fontSize: 17, fontWeight: '800', color: '#1a1a1a', textAlign: 'right' },
  cardSub: { fontSize: 13, color: '#888', textAlign: 'right', lineHeight: 20 },
  keyInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    color: '#1a1a1a',
  },
  btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  saveBtn: {
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  saveBtnSuccess: { backgroundColor: '#4CAF50' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  clearBtn: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: '#f44',
  },
  clearBtnText: { color: '#f44', fontWeight: '600', fontSize: 14 },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: '#1a1a1a', textAlign: 'right' },
  infoText: { fontSize: 14, color: '#666', lineHeight: 22, textAlign: 'right' },
});
