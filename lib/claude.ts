import Anthropic from '@anthropic-ai/sdk';
import * as FileSystem from 'expo-file-system/legacy';
import { CATEGORY_IDS } from './categories';
import { Ingredient } from './db';

let _client: Anthropic | null = null;

export function initClaude(apiKey: string): void {
  _client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

function getClient(): Anthropic {
  if (!_client) throw new Error('Claude client not initialized. Call initClaude(apiKey) first.');
  return _client;
}

export interface RecipeAnalysis {
  title: string;
  category: string;
  ingredients: Ingredient[];
  instructions: string;
  servings: number;
}

export interface ShoppingGroup {
  name: string;
  items: Array<{ name: string; amount: string; unit: string }>;
}

// ─── Analyse recipe image ────────────────────────────────────────────────────

export async function analyzeRecipeImage(imageUri: string): Promise<RecipeAnalysis> {
  const client = getClient();

  // Read the image as base64
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: 'base64' as any,
  });

  // Detect media type from extension
  const ext = imageUri.split('.').pop()?.toLowerCase() ?? 'jpeg';
  const mediaType = ext === 'png' ? 'image/png'
    : ext === 'gif' ? 'image/gif'
    : ext === 'webp' ? 'image/webp'
    : 'image/jpeg';

  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2048,
    thinking: { type: 'enabled', budget_tokens: 1024 },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64 },
          },
          {
            type: 'text',
            text: `אתה עוזר לחילוץ מתכונים מתמונות. חלץ את פרטי המתכון הבאים מהתמונה והחזר JSON תקני בלבד (ללא קוד blocks):

{
  "title": "שם המתכון",
  "category": "אחת מ: ${CATEGORY_IDS}",
  "servings": מספר מנות (ברירת מחדל 4),
  "ingredients": [
    { "name": "שם המרכיב", "amount": "כמות", "unit": "יחידה (כף/כוס/גרם/...)" }
  ],
  "instructions": "הוראות הכנה בטקסט חופשי"
}

אם אינך מזהה מתכון בתמונה, החזר: { "error": "לא זוהה מתכון בתמונה" }`,
          },
        ],
      },
    ],
  });

  // Extract text from response
  const textBlock = response.content.find(b => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('לא התקבלה תשובה מ-Claude');
  }

  // Parse JSON - strip markdown fences if present
  const raw = textBlock.text.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim();
  const parsed = JSON.parse(raw);

  if (parsed.error) throw new Error(parsed.error);

  return {
    title: parsed.title ?? 'מתכון חדש',
    category: parsed.category ?? 'other',
    ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
    instructions: parsed.instructions ?? '',
    servings: typeof parsed.servings === 'number' ? parsed.servings : 4,
  };
}

// ─── Generate shopping list ──────────────────────────────────────────────────

export async function generateShoppingList(
  recipes: Array<{ title: string; ingredients: Ingredient[]; servings: number }>,
  targetServings?: number[]
): Promise<ShoppingGroup[]> {
  const client = getClient();

  // Build the ingredients text
  const ingredientLines = recipes.flatMap((recipe, i) => {
    const scale = targetServings ? (targetServings[i] / recipe.servings) : 1;
    return recipe.ingredients.map(ing => {
      const scaledAmount = scale !== 1 && ing.amount
        ? scaleAmount(ing.amount, scale)
        : ing.amount;
      return `- ${scaledAmount} ${ing.unit} ${ing.name} (עבור: ${recipe.title})`;
    });
  });

  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 2048,
    thinking: { type: 'enabled', budget_tokens: 1024 },
    messages: [
      {
        role: 'user',
        content: `אתה עוזר ביצירת רשימת קניות. בהינתן רשימת המרכיבים הבאה, אחד כפילויות, נרמל כמויות ומיין לפי קבוצות (ירקות ופירות, מוצרי חלב, בשר ודגים, לחם ומאפים, קפואים, שימורים וכמויות יבשות, תבלינים, אחר).

החזר JSON תקני בלבד (ללא קוד blocks):
[
  {
    "name": "שם הקבוצה",
    "items": [
      { "name": "שם המוצר", "amount": "כמות", "unit": "יחידה" }
    ]
  }
]

מרכיבים:
${ingredientLines.join('\n')}`,
      },
    ],
  });

  const textBlock = response.content.find(b => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('לא התקבלה תשובה');
  }

  const raw = textBlock.text.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim();
  const groups = JSON.parse(raw);

  if (!Array.isArray(groups)) throw new Error('תשובה לא תקינה מ-Claude');
  return groups;
}

// ─── Scale amount string ─────────────────────────────────────────────────────

function scaleAmount(amount: string, factor: number): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  const scaled = num * factor;
  // Round to reasonable precision
  return scaled % 1 === 0 ? String(scaled) : scaled.toFixed(1);
}
