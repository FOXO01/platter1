
export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export type Language = 'en' | 'ar' | 'fr' | 'es' | 'zh' | 'ja';
export type Theme = 'light' | 'dark';

export interface Substitution {
  ingredient: string;
  replacement: string;
}

export interface Ingredient {
  name: string;
  quantity?: string;
  expiryDate?: string;
  isExpiringSoon?: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  steps: string[];
  difficulty: Difficulty;
  servings: number;
  calories: number;
  cookingTime: number;
  substitutions: Substitution[];
  isBudgetFriendly: boolean;
}

export interface UserPreferences {
  maxCalories: number;
  budgetFriendly: boolean;
  servings: number;
  difficulty: Difficulty;
  maxTime: number;
}

export interface UserStats {
  xp: number;
  level: number;
  scannedCount: number;
  usageCount: number;
  lastUsageDate: string;
}

export type View = 'recipes' | 'fridge' | 'settings';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
