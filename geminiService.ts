import { GoogleGenAI, Type, GenerateContentParameters } from "@google/genai";
import { Ingredient, Recipe, UserPreferences, Language } from "./types";

async function callWithRetry(
  params: GenerateContentParameters,
  maxRetries = 3
): Promise<any> {
  let delay = 2000;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error: any) {
      const errorMsg = error?.message || "";
      const isRateLimit = 
        error?.status === 429 || 
        errorMsg.toLowerCase().includes('quota') ||
        errorMsg.toLowerCase().includes('429') ||
        errorMsg.toLowerCase().includes('exhausted');

      if (isRateLimit && i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
        continue;
      }
      throw error;
    }
  }
}

/**
 * Batches translation of both ingredients and recipes into a single prompt.
 * This significantly improves performance by reducing network round trips.
 */
export const batchTranslateState = async (
  ingredients: Ingredient[],
  recipes: Recipe[],
  targetLang: Language
): Promise<{ ingredients: Ingredient[], recipes: Recipe[] }> => {
  if (ingredients.length === 0 && recipes.length === 0) return { ingredients: [], recipes: [] };
  
  const prompt = `Translate the following kitchen state into ${targetLang}. 
  Maintain all quantities, IDs, and numeric values exactly as they are.
  
  STATE TO TRANSLATE:
  Ingredients: ${JSON.stringify(ingredients)}
  Recipes: ${JSON.stringify(recipes)}

  RETURN FORMAT:
  A single JSON object with exactly two keys:
  1. "ingredients": Array of translated ingredient objects { name, quantity }.
  2. "recipes": Array of translated recipe objects (translate 'name', 'steps', and 'substitutions').
  
  Ensure strict valid JSON output.`;

  try {
    const response = await callWithRetry({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.STRING }
                },
                required: ["name", "quantity"]
              }
            },
            recipes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                  difficulty: { type: Type.STRING },
                  servings: { type: Type.NUMBER },
                  calories: { type: Type.NUMBER },
                  cookingTime: { type: Type.NUMBER },
                  isBudgetFriendly: { type: Type.BOOLEAN },
                  substitutions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        ingredient: { type: Type.STRING },
                        replacement: { type: Type.STRING }
                      },
                      required: ["ingredient", "replacement"]
                    }
                  }
                },
                required: ["id", "name", "steps", "difficulty", "servings", "calories", "cookingTime", "isBudgetFriendly", "substitutions"]
              }
            }
          },
          required: ["ingredients", "recipes"]
        }
      }
    });
    return JSON.parse(response.text || '{"ingredients":[], "recipes":[]}');
  } catch (e) {
    console.error("Batch translation failed:", e);
    return { ingredients, recipes };
  }
};

export const translateIngredients = async (ingredients: Ingredient[], targetLang: Language): Promise<Ingredient[]> => {
  if (ingredients.length === 0) return [];
  const state = await batchTranslateState(ingredients, [], targetLang);
  return state.ingredients;
};

export const translateRecipes = async (recipes: Recipe[], targetLang: Language): Promise<Recipe[]> => {
  if (recipes.length === 0) return [];
  const state = await batchTranslateState([], recipes, targetLang);
  return state.recipes;
};

export const analyzeFridgeImage = async (base64Image: string, lang: Language = 'en'): Promise<Ingredient[]> => {
  try {
    const response = await callWithRetry({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image,
            },
          },
          {
            text: `Identify all visible food items in this kitchen/fridge image. Be extremely specific.
            IMPORTANT: Return the names and quantities strictly in the following language: ${lang}.
            Return a JSON array of objects with 'name' and 'quantity' fields.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.STRING }
            },
            required: ["name", "quantity"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  } catch (e) {
    throw e;
  }
};

export const generateRecipes = async (
  ingredients: Ingredient[],
  preferences: UserPreferences,
  lang: Language = 'en'
): Promise<Recipe[]> => {
  const ingredientStrings = ingredients.map(i => `${i.quantity || ''} ${i.name}`).join(', ');
  
  const prompt = `Act as a Michelin-starred Executive Chef with a deep understanding of flavor profiles and culinary chemistry. 

  Ingredients available in the user's kitchen: ${ingredientStrings}. 
  User Target Language for output: ${lang}.
  
  Suggest 3 recipes with these constraints:
  - Max Calories: ${preferences.maxCalories}
  - Budget Friendly: ${preferences.budgetFriendly}
  - Servings: ${preferences.servings}
  - Difficulty: ${preferences.difficulty}
  - Max Time: ${preferences.maxTime} mins.
  
  STRICT CULINARY LOGIC RULES:
  1. FLAVOR HARMONY IS MANDATORY: Only suggest recipes that are logically delicious. Do NOT create "franken-foods".
  2. ABSOLUTELY FORBIDDEN PAIRINGS: Do not mix ingredients that clash fundamentally. Examples of what NOT to do: 
     - No mixing sweet fruits (like grapes or sugar) with savory/salty boiled eggs unless it's a specific, world-renowned classic recipe (like a proper Waldorf salad).
     - No putting grapes or berries in a tomato-based pasta sauce.
     - No using sugar as a primary seasoning for savory proteins unless it's a balanced glaze (like Teriyaki).
  3. LOGICAL GROUPING: Only use subsets of ingredients that actually go together. If the user has tomatoes, eggs, and grapes, do NOT mix them all. Make an omelette with tomatoes, OR a fruit salad with grapes. 
  4. SELECTIVE USE: You are NOT required to use every ingredient. Quality over quantity.
  5. AUTHENTICITY: Follow real-world culinary techniques.
  
  CRITICAL TRANSLATION REQUIREMENTS:
  1. The 'name' of the dish MUST be translated into ${lang}.
  2. EVERY item in the 'steps' array MUST be translated into ${lang}.
  3. All 'substitutions' MUST be translated into ${lang}.
  
  Return strictly valid JSON according to the provided schema. Do not include any text outside the JSON block.`;

  try {
    const response = await callWithRetry({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              difficulty: { type: Type.STRING },
              servings: { type: Type.NUMBER },
              calories: { type: Type.NUMBER },
              cookingTime: { type: Type.NUMBER },
              isBudgetFriendly: { type: Type.BOOLEAN },
              substitutions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    ingredient: { type: Type.STRING },
                    replacement: { type: Type.STRING }
                  },
                  required: ["ingredient", "replacement"]
                }
              }
            },
            required: ["id", "name", "steps", "difficulty", "servings", "calories", "cookingTime", "isBudgetFriendly", "substitutions"]
          }
        }
      },
    });
    return JSON.parse(response.text || "[]");
  } catch (e) {
    throw e;
  }
};
