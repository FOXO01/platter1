import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Difficulty, Recipe, Ingredient, UserPreferences, Language, UserStats, View, Theme } from './types';
import { generateRecipes, analyzeFridgeImage, batchTranslateState } from './geminiService';
import { UI_STRINGS } from './constants/translations';
import Navbar from './components/Navbar';
import RecipeCard from './components/RecipeCard';
import PreferencePanel from './components/PreferencePanel';
import IngredientBadge from './components/IngredientBadge';
import ChefQuoteBanner from './components/ChefQuoteBanner';
import { Plus, ChefHat, Moon, Sun, ChevronDown, Globe, X, AlertTriangle, Camera, Key, Lock, Sparkles, Zap, Info, Loader2 } from 'lucide-react';

const DAILY_USAGE_LIMIT = 5;

const App: React.FC = () => {
  const [view, setView] = useState<View>('fridge');
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  
  // Kitchen state
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  
  // Performance: Translation Cache
  const [translationCache, setTranslationCache] = useState<Record<string, { ingredients: Ingredient[], recipes: Recipe[] }>>({});
  
  const [error, setError] = useState<{ message: string; isQuota: boolean; isInvalid?: boolean } | null>(null);
  const [hasCustomKey, setHasCustomKey] = useState<boolean>(false);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');

  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('platter_lang') as Language) || 'en');
  const prevLanguageRef = useRef<Language>(language);
  
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('platter_theme') as Theme) || 'light');
  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('platter_stats');
    const today = new Date().toDateString();
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.lastUsageDate !== today) {
        return { ...parsed, usageCount: 0, lastUsageDate: today };
      }
      return parsed;
    }
    return { xp: 250, level: 1, scannedCount: 0, usageCount: 0, lastUsageDate: today };
  });

  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [preferences, setPreferences] = useState<UserPreferences>({
    maxCalories: 800,
    budgetFriendly: false,
    servings: 2,
    difficulty: Difficulty.EASY,
    maxTime: 45
  });

  const t = useMemo(() => UI_STRINGS[language], [language]);

  const requestedLanguages = [
    { code: 'en', label: 'English', flag: '🇺🇸' },
    { code: 'ar', label: 'Arabic', flag: '🇸🇦' },
    { code: 'fr', label: 'French', flag: '🇫🇷' },
    { code: 'es', label: 'Spanish', flag: '🇪🇸' },
    { code: 'ja', label: 'Japanese', flag: '🇯🇵' },
  ];

  // Invalidate cache when core data changes
  const clearCacheExceptCurrent = (lang: Language, ings: Ingredient[], recs: Recipe[]) => {
    setTranslationCache({ [lang]: { ingredients: ings, recipes: recs } });
  };

  // Handle Language Change Translation with Caching
  useEffect(() => {
    const handleLanguageChange = async () => {
      if (prevLanguageRef.current !== language) {
        // Check cache first for instant switch
        if (translationCache[language]) {
          setIngredients(translationCache[language].ingredients);
          setRecipes(translationCache[language].recipes);
          prevLanguageRef.current = language;
          return;
        }

        // Translate if not in cache
        if (ingredients.length > 0 || recipes.length > 0) {
          setIsTranslating(true);
          try {
            const translated = await batchTranslateState(ingredients, recipes, language);
            setIngredients(translated.ingredients);
            setRecipes(translated.recipes);
            // Save to cache
            setTranslationCache(prev => ({
              ...prev,
              [language]: translated
            }));
          } catch (err) {
            console.error("Auto-translation failed:", err);
          } finally {
            setIsTranslating(false);
          }
        }
        prevLanguageRef.current = language;
      }
    };

    handleLanguageChange();
  }, [language, translationCache]);

  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      if (window.aistudio?.hasSelectedApiKey) {
        // @ts-ignore
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasCustomKey(selected);
      }
    };
    checkKey();
  }, [view]);

  useEffect(() => {
    localStorage.setItem('platter_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('platter_lang', language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    localStorage.setItem('platter_theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  const handleApiError = (e: any) => {
    console.error("API Error encountered:", e);
    const errorMsg = e?.message || (typeof e === 'string' ? e : "Unknown API Error");
    const errorStr = errorMsg.toLowerCase();
    const isQuota = e?.status === 429 || errorStr.includes('quota') || errorStr.includes('429') || errorStr.includes('exhausted');
    const isInvalid = errorStr.includes('entity was not found') || errorStr.includes('invalid api key');
    setError({
      message: isQuota ? t.quotaError : isInvalid ? "Invalid API Key. Please select a valid paid key in Settings." : `Error: ${errorMsg}`,
      isQuota,
      isInvalid
    });
    setLoading(false);
    setIsScanning(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsScanning(true);
    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = (reader.result as string).split(',')[1];
      try {
        const detected = await analyzeFridgeImage(base64Data, language);
        if (detected.length > 0) {
          const newIngredients = [...ingredients, ...detected];
          setIngredients(newIngredients);
          clearCacheExceptCurrent(language, newIngredients, recipes);
          updateStats(150 * detected.length);
        } else {
          setError({ message: "No items detected. Try another photo!", isQuota: false });
        }
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsScanning(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const findRecipes = async () => {
    if (ingredients.length === 0) return;
    if (stats.usageCount >= DAILY_USAGE_LIMIT) {
      setError({ message: t.limitReached + ". " + t.limitSub, isQuota: false });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const suggested = await generateRecipes(ingredients, preferences, language);
      if (suggested && suggested.length > 0) {
        setRecipes(suggested);
        clearCacheExceptCurrent(language, ingredients, suggested);
        setView('recipes');
        setStats(prev => ({ ...prev, usageCount: prev.usageCount + 1 }));
      } else {
        throw new Error("The chef couldn't find any recipes for those ingredients.");
      }
    } catch (error) { 
      handleApiError(error);
      setView('fridge');
    } finally { 
      setLoading(false); 
    }
  };

  const updateStats = (xpGained: number) => {
    setStats(prev => {
      let newXp = prev.xp + xpGained;
      let newLevel = prev.level;
      if (newXp >= 1000) { newXp -= 1000; newLevel += 1; }
      return { ...prev, scannedCount: (prev.scannedCount || 0) + 1, xp: newXp, level: newLevel };
    });
  };

  const chefLevels = [
    { name: "Novice Chef", color: "text-stone-400" },
    { name: "Sous Chef", color: "text-blue-500" },
    { name: "Head Chef", color: "text-orange-500" },
    { name: "Master Chef", color: "text-rose-600" }
  ];
  const currentLevelInfo = chefLevels[Math.min(stats.level - 1, chefLevels.length - 1)];
  const remainingUses = Math.max(0, DAILY_USAGE_LIMIT - stats.usageCount);

  return (
    <div className={`min-h-screen pb-32 md:pb-40 transition-colors duration-300 ${theme === 'dark' ? 'bg-stone-950 text-stone-100' : 'bg-stone-50 text-stone-900'}`} dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <header className={`sticky top-0 z-50 border-b backdrop-blur-xl ${theme === 'dark' ? 'bg-stone-900/90 border-stone-800 shadow-none' : 'bg-white/90 border-stone-200 shadow-sm'}`}>
        <div className="max-w-4xl mx-auto px-4 md:px-6 py-2.5 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-4">
            <div className="bg-orange-600 p-1.5 md:p-2.5 rounded-lg md:rounded-2xl shadow-lg shadow-orange-500/30 active:scale-90 transition-transform">
              <ChefHat className="text-white w-4 h-4 md:w-6 md:h-6" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-base md:text-xl font-black tracking-tight leading-none">Platter</h1>
              <span className={`text-[8px] md:text-[10px] font-black uppercase tracking-widest mt-0.5 md:mt-1 ${currentLevelInfo.color}`}>
                LVL {stats.level}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <div className="relative" ref={langMenuRef}>
              <button onClick={() => setIsLangMenuOpen(!isLangMenuOpen)} className={`flex items-center gap-1.5 px-2 md:px-3 py-1.5 md:py-2 rounded-xl md:rounded-2xl border transition-all active:scale-95 ${theme === 'dark' ? 'bg-stone-800 border-stone-700 text-stone-200' : 'bg-white border-stone-200 text-stone-700 shadow-sm'}`}>
                <Globe className="w-3.5 h-3.5 text-orange-600" />
                <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest">{t.lang}</span>
                <ChevronDown className={`w-3 h-3 text-stone-400 transition-transform ${isLangMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {isLangMenuOpen && (
                <div className={`absolute top-full mt-2 w-40 md:w-48 p-1.5 md:p-2 rounded-2xl md:rounded-3xl border shadow-2xl animate-in zoom-in-95 fade-in duration-200 z-50 ${language === 'ar' ? 'left-0' : 'right-0'} ${theme === 'dark' ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-100'}`}>
                  {requestedLanguages.map((lang) => (
                    <button key={lang.code} onClick={() => { setLanguage(lang.code as Language); setIsLangMenuOpen(false); }} className={`w-full flex items-center justify-between px-3 md:px-4 py-2 md:py-3 rounded-xl md:rounded-2xl transition-all ${language === lang.code ? 'bg-orange-600 text-white' : 'hover:bg-stone-50 dark:hover:bg-stone-800'}`}>
                      <div className="flex items-center gap-2 md:gap-3">
                        <span className="text-base md:text-lg">{lang.flag}</span>
                        <span className="text-[10px] md:text-xs font-black uppercase tracking-widest">{lang.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} className={`p-1.5 md:p-2.5 rounded-xl md:rounded-2xl border transition-all active:scale-90 ${theme === 'dark' ? 'bg-stone-800 border-stone-700 text-amber-400' : 'bg-white border-stone-200 text-stone-400 hover:text-orange-600 shadow-sm'}`}>
              {theme === 'light' ? <Moon className="w-4 h-4 md:w-5 md:h-5" /> : <Sun className="w-4 h-4 md:w-5 md:h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Global Translation Loader */}
      {isTranslating && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-orange-600 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 animate-bounce">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-[10px] font-black uppercase tracking-widest">Translating Kitchen...</span>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 md:px-6 pt-4 md:pt-10">
        {view === 'fridge' && (
          <div className="space-y-6 md:space-y-10 animate-in slide-in-from-bottom-6 fade-in duration-700">
            <ChefQuoteBanner theme={theme} language={language} />
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl md:text-5xl font-black tracking-tighter leading-none">{t.title}</h2>
                <p className="text-stone-400 text-[8px] md:text-xs font-black uppercase tracking-[0.2em] mt-2 md:mt-4">
                  {ingredients.length} {t.title === "Your Fridge" ? "items identified" : "عنصراً تم تحديدها"}
                </p>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-stone-400 mb-1">{t.usageLeft}</span>
                <div className="flex gap-1">
                  {Array.from({ length: DAILY_USAGE_LIMIT }).map((_, i) => (
                    <div key={i} className={`w-2 md:w-3 h-2 md:h-3 rounded-full transition-all duration-500 ${i < remainingUses ? 'bg-orange-500' : 'bg-stone-200 dark:bg-stone-800'}`} />
                  ))}
                </div>
              </div>
            </div>
            {(loading || isScanning) ? (
              <div className="flex flex-col items-center justify-center py-16 md:py-40 space-y-4 md:space-y-6">
                <div className="relative">
                  <div className="w-16 h-16 md:w-32 md:h-32 rounded-full border-4 border-orange-500/20 animate-ping absolute" />
                  <div className="w-16 h-16 md:w-32 md:h-32 rounded-full border-4 border-stone-200 dark:border-stone-800 animate-pulse flex items-center justify-center">
                    <Sparkles className="w-6 h-6 md:w-10 md:h-10 text-orange-600 animate-spin" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-lg md:text-2xl font-black tracking-tight">{isScanning ? t.scanning : t.thinking}</p>
                  <p className="text-stone-400 text-[10px] md:text-xs mt-2 font-medium tracking-wide">{isScanning ? t.scanningSub : t.thinkingSub}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6 md:space-y-10">
                <div className="flex flex-wrap gap-1.5 md:gap-4 min-h-[60px] md:min-h-[100px]">
                  {ingredients.length > 0 ? ingredients.map((ing, idx) => (
                    <IngredientBadge key={idx} ingredient={ing} theme={theme} onRemove={() => {
                      const newIngs = ingredients.filter((_, i) => i !== idx);
                      setIngredients(newIngs);
                      clearCacheExceptCurrent(language, newIngs, recipes);
                    }} />
                  )) : (
                    <div className={`w-full py-12 md:py-32 text-center rounded-3xl md:rounded-[4rem] border-2 border-dashed flex flex-col items-center gap-4 md:gap-8 group transition-all ${theme === 'dark' ? 'bg-stone-900/40 border-stone-800' : 'bg-white border-stone-100 hover:border-orange-200 shadow-sm'}`}>
                       <div className="w-12 h-12 md:w-20 md:h-20 bg-stone-50 dark:bg-stone-800 rounded-2xl md:rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Plus className="w-6 h-6 md:w-10 md:h-10 text-stone-300" />
                       </div>
                       <p className="font-black text-lg md:text-2xl text-stone-400">{t.emptySub}</p>
                    </div>
                  )}
                </div>
                <div className={`pt-8 md:pt-12 border-t space-y-8 md:space-y-12 ${theme === 'dark' ? 'border-stone-800' : 'border-stone-200'}`}>
                  <PreferencePanel preferences={preferences} setPreferences={setPreferences} t={t} theme={theme} />
                  <div className="space-y-4">
                    <button onClick={findRecipes} disabled={ingredients.length === 0 || remainingUses <= 0 || isTranslating} className={`w-full text-white py-4 md:py-8 rounded-2xl md:rounded-4xl font-black text-lg md:text-2xl transition-all flex items-center justify-center gap-3 md:gap-4 active:scale-95 ${remainingUses > 0 ? 'bg-orange-600 hover:bg-orange-700 shadow-xl shadow-orange-600/20' : 'bg-stone-400 cursor-not-allowed opacity-80'}`}>
                      {remainingUses > 0 ? <ChefHat className="w-6 h-6 md:w-8 md:h-8" /> : <Lock className="w-6 h-6 md:w-8 md:h-8" />}
                      {remainingUses > 0 ? t.find : t.limitReached}
                    </button>
                    {remainingUses <= 0 && (
                      <div className="flex items-center gap-2 justify-center text-stone-400 text-xs font-bold animate-in fade-in slide-in-from-top-2">
                        <Info className="w-4 h-4" />
                        {t.limitSub}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {view === 'recipes' && (
          <div className="space-y-6 animate-in slide-in-from-right-10 fade-in duration-500">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl md:text-5xl font-black tracking-tighter">{t.recipesTab}</h2>
              <button onClick={() => setView('fridge')} className="text-stone-400 font-black uppercase text-[10px] tracking-widest hover:text-orange-600 transition-colors">{t.back}</button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:gap-8">
              {recipes.map(recipe => <RecipeCard key={recipe.id} recipe={recipe} t={t} theme={theme} />)}
            </div>
          </div>
        )}
        {view === 'settings' && (
           <div className="space-y-6 md:space-y-10 animate-in slide-in-from-right-10 fade-in duration-500">
              <h2 className="text-2xl md:text-5xl font-black tracking-tighter">Profile</h2>
              <div className={`p-5 md:p-8 rounded-3xl md:rounded-[3rem] border ${theme === 'dark' ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-100 shadow-sm'} space-y-6 md:space-y-8`}>
                  <div className="flex items-center gap-4 md:gap-6">
                     <div className="w-14 h-14 md:w-20 md:h-20 rounded-full bg-orange-600 flex items-center justify-center text-xl md:text-3xl font-black text-white">{stats.level}</div>
                     <div>
                        <p className="text-lg md:text-2xl font-black">{currentLevelInfo.name}</p>
                        <p className="text-stone-400 text-xs md:text-base font-bold">{stats.xp} / 1000 XP</p>
                     </div>
                  </div>
                  <div className="p-4 md:p-6 rounded-2xl md:rounded-3xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50 flex items-center justify-between">
                    <div>
                      <p className="font-black text-sm md:text-base">{t.usageLeft}</p>
                      <p className="text-[10px] md:text-xs text-stone-400">{remainingUses} / {DAILY_USAGE_LIMIT} available</p>
                    </div>
                    <Zap className={`w-6 h-6 ${remainingUses > 0 ? 'text-orange-600' : 'text-stone-400'}`} />
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:gap-4">
                      <button onClick={async () => { 
                        // @ts-ignore
                        await window.aistudio.openSelectKey(); 
                      }} className="w-full flex items-center justify-between p-4 md:p-6 rounded-2xl md:rounded-3xl border border-stone-200 dark:border-stone-800 hover:border-orange-500 transition-all text-left">
                          <div>
                            <p className="font-black text-sm md:text-base">API Key Config</p>
                            <p className="text-[10px] md:text-xs text-stone-400">{hasCustomKey ? "Active: Personal Key" : "Using Shared Quota"}</p>
                          </div>
                          <Key className="w-5 h-5 md:w-6 md:h-6 text-orange-600" />
                      </button>
                      <button onClick={() => { localStorage.clear(); window.location.reload(); }} className="w-full p-4 md:p-6 rounded-2xl md:rounded-3xl bg-rose-50 dark:bg-rose-950/20 text-rose-600 font-black border border-rose-100 dark:border-rose-900/30 text-sm md:text-base">{t.clearData}</button>
                  </div>
              </div>
           </div>
        )}
      </main>
      {view === 'fridge' && (
        <div className={`fixed bottom-24 md:bottom-32 z-50 flex flex-col gap-3 md:gap-4 ${language === 'ar' ? 'left-4 md:left-6' : 'right-4 md:right-6'}`}>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" capture="environment" className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="p-3.5 md:p-5 rounded-2xl md:rounded-3xl shadow-2xl bg-white dark:bg-stone-800 text-orange-600 border border-stone-200 dark:border-stone-700 active:scale-90 transition-all"><Camera className="w-6 h-6 md:w-8 md:h-8" /></button>
          <button onClick={() => setIsAddModalOpen(true)} className="p-3.5 md:p-5 rounded-2xl md:rounded-3xl shadow-2xl bg-orange-600 text-white active:scale-90 transition-all"><Plus className="w-6 h-6 md:w-8 md:h-8" /></button>
        </div>
      )}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-end md:items-center justify-center p-0 md:p-6">
          <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsAddModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-stone-900 rounded-t-3xl md:rounded-[3rem] p-6 md:p-8 shadow-2xl animate-in slide-in-from-bottom-full duration-500">
             <div className="flex justify-between items-center mb-6 md:mb-8">
                <h3 className="text-xl md:text-2xl font-black">{t.addIngredientTitle}</h3>
                <button onClick={() => setIsAddModalOpen(false)} className="p-1.5 md:p-2 rounded-lg md:rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-400"><X className="w-5 h-5" /></button>
             </div>
             <form onSubmit={(e) => {
                e.preventDefault();
                if(!newItemName.trim()) return;
                const newIngredients = [...ingredients, { name: newItemName.trim(), quantity: newItemQuantity.trim() || '1' }];
                setIngredients(newIngredients);
                clearCacheExceptCurrent(language, newIngredients, recipes);
                setNewItemName('');
                setNewItemQuantity('');
                setIsAddModalOpen(false);
                updateStats(50);
             }} className="space-y-4 md:space-y-6">
                <div className="space-y-3 md:space-y-4">
                  <input autoFocus placeholder={t.ingredientPlaceholder} value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="w-full p-4 md:p-5 rounded-xl md:rounded-2xl bg-stone-50 dark:bg-stone-800 border-2 border-transparent focus:border-orange-500 outline-none font-black text-lg md:text-xl" />
                  <input type="text" placeholder={t.quantityPlaceholder} value={newItemQuantity} onChange={(e) => setNewItemQuantity(e.target.value)} className="w-full p-4 md:p-5 rounded-xl md:rounded-2xl bg-stone-50 dark:bg-stone-800 border-2 border-transparent focus:border-orange-500 outline-none font-black text-base md:text-lg" />
                </div>
                <button type="submit" className="w-full py-4 md:py-5 rounded-xl md:rounded-2xl bg-orange-600 text-white font-black text-base md:text-lg shadow-xl shadow-orange-600/20 active:scale-95 transition-transform">{t.addToFridge}</button>
             </form>
          </div>
        </div>
      )}
      {error && (
        <div className="fixed top-20 md:top-24 left-1/2 -translate-x-1/2 z-[300] w-[92%] max-w-lg animate-in slide-in-from-top-10 fade-in duration-300">
           <div className="bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-900 p-4 md:p-5 rounded-2xl md:rounded-3xl shadow-2xl flex items-start gap-3 md:gap-4">
              <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2 md:space-y-3">
                 <p className="font-bold text-rose-900 dark:text-rose-100 text-xs md:text-sm leading-snug">{error.message}</p>
                 {(error.isQuota || error.isInvalid) && (
                   <button onClick={async () => { 
                     // @ts-ignore
                     await window.aistudio.openSelectKey(); 
                     setError(null); 
                   }} className="px-3 md:px-4 py-1.5 md:py-2 bg-rose-600 text-white rounded-lg md:rounded-xl font-black text-[9px] md:text-xs uppercase tracking-widest">Select Paid Key</button>
                 )}
              </div>
              <button onClick={() => setError(null)} className="text-rose-400"><X className="w-5 h-5" /></button>
           </div>
        </div>
      )}
      <Navbar currentView={view} setView={setView} t={t} />
    </div>
  );
};

export default App;
