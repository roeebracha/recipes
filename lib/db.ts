import * as SQLite from 'expo-sqlite';

export interface Recipe {
  id: number;
  title: string;
  category: string;
  image_uri: string;
  ingredients: Ingredient[];
  instructions: string;
  servings: number;
  created_at: string;
}

export interface Ingredient {
  name: string;
  amount: string;
  unit: string;
}

export interface ShoppingItem {
  id: number;
  list_id: number;
  ingredient_name: string;
  amount: string;
  unit: string;
  group_name: string;
  checked: boolean;
}

export interface ShoppingList {
  id: number;
  name: string;
  created_at: string;
  items?: ShoppingItem[];
}

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('recipes.db');
    await initDb(db);
  }
  return db;
}

async function initDb(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'other',
      image_uri TEXT NOT NULL DEFAULT '',
      ingredients_json TEXT NOT NULL DEFAULT '[]',
      instructions TEXT NOT NULL DEFAULT '',
      servings INTEGER NOT NULL DEFAULT 4,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shopping_lists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shopping_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      list_id INTEGER NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
      ingredient_name TEXT NOT NULL,
      amount TEXT NOT NULL DEFAULT '',
      unit TEXT NOT NULL DEFAULT '',
      group_name TEXT NOT NULL DEFAULT 'כללי',
      checked INTEGER NOT NULL DEFAULT 0
    );
  `);
}

// ─── Recipes ─────────────────────────────────────────────────────────────────

export async function getAllRecipes(): Promise<Recipe[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<any>(`
    SELECT * FROM recipes ORDER BY created_at DESC
  `);
  return rows.map(rowToRecipe);
}

export async function getRecipesByCategory(category: string): Promise<Recipe[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM recipes WHERE category = ? ORDER BY created_at DESC`,
    [category]
  );
  return rows.map(rowToRecipe);
}

export async function getRecipeById(id: number): Promise<Recipe | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<any>(
    `SELECT * FROM recipes WHERE id = ?`,
    [id]
  );
  return row ? rowToRecipe(row) : null;
}

export async function searchRecipes(query: string): Promise<Recipe[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM recipes WHERE title LIKE ? ORDER BY created_at DESC`,
    [`%${query}%`]
  );
  return rows.map(rowToRecipe);
}

export async function insertRecipe(recipe: Omit<Recipe, 'id' | 'created_at'>): Promise<number> {
  const database = await getDb();
  const result = await database.runAsync(
    `INSERT INTO recipes (title, category, image_uri, ingredients_json, instructions, servings)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      recipe.title,
      recipe.category,
      recipe.image_uri,
      JSON.stringify(recipe.ingredients),
      recipe.instructions,
      recipe.servings,
    ]
  );
  return result.lastInsertRowId;
}

export async function updateRecipe(id: number, recipe: Partial<Omit<Recipe, 'id' | 'created_at'>>): Promise<void> {
  const database = await getDb();
  const fields: string[] = [];
  const values: any[] = [];

  if (recipe.title !== undefined)        { fields.push('title = ?');             values.push(recipe.title); }
  if (recipe.category !== undefined)     { fields.push('category = ?');          values.push(recipe.category); }
  if (recipe.image_uri !== undefined)    { fields.push('image_uri = ?');         values.push(recipe.image_uri); }
  if (recipe.ingredients !== undefined)  { fields.push('ingredients_json = ?');  values.push(JSON.stringify(recipe.ingredients)); }
  if (recipe.instructions !== undefined) { fields.push('instructions = ?');      values.push(recipe.instructions); }
  if (recipe.servings !== undefined)     { fields.push('servings = ?');          values.push(recipe.servings); }

  if (fields.length === 0) return;
  values.push(id);
  await database.runAsync(`UPDATE recipes SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function deleteRecipe(id: number): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM recipes WHERE id = ?`, [id]);
}

function rowToRecipe(row: any): Recipe {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    image_uri: row.image_uri,
    ingredients: JSON.parse(row.ingredients_json ?? '[]'),
    instructions: row.instructions,
    servings: row.servings,
    created_at: row.created_at,
  };
}

// ─── Shopping Lists ───────────────────────────────────────────────────────────

export async function getShoppingLists(): Promise<ShoppingList[]> {
  const database = await getDb();
  const rows = await database.getAllAsync<any>(
    `SELECT * FROM shopping_lists ORDER BY created_at DESC`
  );
  return rows.map(r => ({ id: r.id, name: r.name, created_at: r.created_at }));
}

export async function getShoppingListWithItems(listId: number): Promise<ShoppingList | null> {
  const database = await getDb();
  const list = await database.getFirstAsync<any>(
    `SELECT * FROM shopping_lists WHERE id = ?`, [listId]
  );
  if (!list) return null;

  const items = await database.getAllAsync<any>(
    `SELECT * FROM shopping_items WHERE list_id = ? ORDER BY group_name, ingredient_name`,
    [listId]
  );
  return {
    id: list.id,
    name: list.name,
    created_at: list.created_at,
    items: items.map(i => ({
      id: i.id,
      list_id: i.list_id,
      ingredient_name: i.ingredient_name,
      amount: i.amount,
      unit: i.unit,
      group_name: i.group_name,
      checked: i.checked === 1,
    })),
  };
}

export async function createShoppingList(name: string): Promise<number> {
  const database = await getDb();
  const result = await database.runAsync(
    `INSERT INTO shopping_lists (name) VALUES (?)`, [name]
  );
  return result.lastInsertRowId;
}

export async function addShoppingItems(
  listId: number,
  items: Array<{ name: string; amount: string; unit: string; group: string }>
): Promise<void> {
  const database = await getDb();
  await database.withTransactionAsync(async () => {
    for (const item of items) {
      await database.runAsync(
        `INSERT INTO shopping_items (list_id, ingredient_name, amount, unit, group_name)
         VALUES (?, ?, ?, ?, ?)`,
        [listId, item.name, item.amount, item.unit, item.group]
      );
    }
  });
}

export async function toggleShoppingItem(itemId: number, checked: boolean): Promise<void> {
  const database = await getDb();
  await database.runAsync(
    `UPDATE shopping_items SET checked = ? WHERE id = ?`,
    [checked ? 1 : 0, itemId]
  );
}

export async function deleteShoppingList(listId: number): Promise<void> {
  const database = await getDb();
  await database.runAsync(`DELETE FROM shopping_lists WHERE id = ?`, [listId]);
}
