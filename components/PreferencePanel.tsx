
import React from 'react';
import { UserPreferences, Difficulty, Theme } from '../types';
import { Sliders, Users, Flame, Clock, ChefHat, Zap } from 'lucide-react';

interface PreferencePanelProps {
  preferences: UserPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>;
  t: any;
  theme: Theme;
}

const PreferencePanel: React.FC<PreferencePanelProps> = ({ preferences, setPreferences, t, theme }) => {
  const isDark = theme === 'dark';

  const caloriesPresets = [
    { label: t.presetLight, value: 400 },
    { label: t.presetBalanced, value: 700 },
    { label: t.presetHearty, value: 1000 },
  ];

  const timePresets = [
    { label: t.presetQuick, value: 20 },
    { label: t.presetStandard, value: 45 },
    { label: t.presetGourmet, value: 90 },
  ];

  const difficultyLabels: Record<string, string> = {
    [Difficulty.EASY]: t.difficultyEasy,
    [Difficulty.MEDIUM]: t.difficultyMedium,
    [Difficulty.HARD]: t.difficultyHard,
  };

  return (
    <div className={`p-5 md:p-8 rounded-3xl md:rounded-[3rem] border shadow-2xl space-y-6 md:space-y-10 ${isDark ? 'bg-stone-900 border-stone-800 shadow-none' : 'bg-white border-stone-100 shadow-stone-200/50'}`}>
      <div className={`flex items-center gap-2 md:gap-3 border-b pb-4 md:pb-6 ${isDark ? 'border-stone-800' : 'border-stone-50'}`}>
        <div className="bg-orange-600/10 p-1.5 md:p-2 rounded-lg md:rounded-xl">
          <Sliders className="w-4 h-4 md:w-5 md:h-5 text-orange-600" />
        </div>
        <h3 className="text-xl md:text-2xl font-black tracking-tight">{t.customization}</h3>
      </div>
      
      <div className="grid grid-cols-1 gap-6 md:gap-10">
        
        {/* Calories Selection */}
        <div className="space-y-3 md:space-y-6">
          <div className="flex justify-between items-end">
            <div className="space-y-0.5 md:space-y-1">
              <label className="text-[8px] md:text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] flex items-center gap-1.5 md:gap-2">
                <Flame className="w-3 h-3" /> {t.calories}
              </label>
              <p className="text-xl md:text-2xl font-black tracking-tight">{preferences.maxCalories} <span className="text-xs text-stone-400 font-bold uppercase tracking-widest ml-0.5">{t.kcalMax}</span></p>
            </div>
            <div className="flex gap-1.5">
              {caloriesPresets.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setPreferences({ ...preferences, maxCalories: preset.value })}
                  className={`px-2.5 md:px-3 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[8px] md:text-[10px] font-black uppercase transition-all active:scale-95 ${
                    preferences.maxCalories === preset.value 
                      ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' 
                      : (isDark ? 'bg-stone-800 text-stone-400' : 'bg-stone-100 text-stone-500')
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input 
            type="range" 
            min="200" 
            max="1500" 
            step="50"
            value={preferences.maxCalories}
            onChange={(e) => setPreferences({ ...preferences, maxCalories: parseInt(e.target.value) })}
            className="w-full accent-orange-600 h-1 md:h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full appearance-none cursor-pointer"
          />
        </div>

        {/* Servings Selection */}
        <div className="space-y-3 md:space-y-4">
          <label className="text-[8px] md:text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] flex items-center gap-1.5 md:gap-2">
            <Users className="w-3 h-3" /> {t.servings}
          </label>
          <div className="grid grid-cols-5 gap-2 md:gap-3">
            {[1, 2, 4, 6, 8].map(n => (
              <button
                key={n}
                onClick={() => setPreferences({ ...preferences, servings: n })}
                className={`flex flex-col items-center justify-center py-3 md:py-4 rounded-xl md:rounded-2xl border transition-all active:scale-90 ${
                  preferences.servings === n 
                    ? 'bg-orange-600 border-orange-600 text-white shadow-xl shadow-orange-600/20' 
                    : (isDark ? 'bg-stone-800/50 border-stone-800 text-stone-500 hover:border-stone-700' : 'bg-stone-50 border-stone-100 text-stone-400 hover:border-orange-200')
                }`}
              >
                <span className="text-base md:text-lg font-black">{n}</span>
                <span className="text-[7px] md:text-[8px] font-black uppercase tracking-tighter opacity-60">{t.ppl}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Selection */}
        <div className="space-y-3 md:space-y-4">
          <label className="text-[8px] md:text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] flex items-center gap-1.5 md:gap-2">
            <ChefHat className="w-3 h-3" /> {t.difficulty}
          </label>
          <div className={`flex p-1 md:p-1.5 rounded-2xl md:rounded-[2rem] gap-1 ${isDark ? 'bg-stone-800/50' : 'bg-stone-100'}`}>
            {Object.values(Difficulty).map(d => (
              <button
                key={d}
                onClick={() => setPreferences({ ...preferences, difficulty: d as Difficulty })}
                className={`flex-1 py-3 md:py-4 rounded-xl md:rounded-[1.5rem] text-[9px] md:text-xs font-black uppercase tracking-widest transition-all ${
                  preferences.difficulty === d 
                    ? (isDark ? 'bg-stone-700 text-white shadow-xl' : 'bg-white text-orange-600 shadow-xl') 
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                {difficultyLabels[d]}
              </button>
            ))}
          </div>
        </div>

        {/* Time Selection */}
        <div className="space-y-3 md:space-y-6">
          <div className="flex justify-between items-end">
            <div className="space-y-0.5 md:space-y-1">
              <label className="text-[8px] md:text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] flex items-center gap-1.5 md:gap-2">
                <Clock className="w-3 h-3" /> {t.time}
              </label>
              <p className="text-xl md:text-2xl font-black tracking-tight">{preferences.maxTime} <span className="text-xs text-stone-400 font-bold uppercase tracking-widest ml-0.5">{t.minutes}</span></p>
            </div>
            <div className="flex gap-1.5">
              {timePresets.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setPreferences({ ...preferences, maxTime: preset.value })}
                  className={`px-2.5 md:px-3 py-1.5 md:py-2 rounded-lg md:rounded-xl text-[8px] md:text-[10px] font-black uppercase transition-all active:scale-95 ${
                    preferences.maxTime === preset.value 
                      ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20' 
                      : (isDark ? 'bg-stone-800 text-stone-400' : 'bg-stone-100 text-stone-500')
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input 
            type="range" 
            min="10" 
            max="120" 
            step="5"
            value={preferences.maxTime}
            onChange={(e) => setPreferences({ ...preferences, maxTime: parseInt(e.target.value) })}
            className="w-full accent-orange-600 h-1 md:h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full appearance-none cursor-pointer"
          />
        </div>

        {/* Budget Friendly Toggle */}
        <button 
          onClick={() => setPreferences({ ...preferences, budgetFriendly: !preferences.budgetFriendly })}
          className={`flex items-center justify-between p-4 md:p-6 rounded-2xl md:rounded-[2rem] border transition-all active:scale-95 ${
            preferences.budgetFriendly 
              ? 'bg-emerald-600/5 border-emerald-600/20' 
              : (isDark ? 'bg-stone-800/20 border-stone-800' : 'bg-stone-50 border-stone-100')
          }`}
        >
          <div className="flex items-center gap-3 md:gap-4">
            <div className={`p-2 md:p-3 rounded-lg md:rounded-2xl transition-colors ${preferences.budgetFriendly ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'bg-stone-200 dark:bg-stone-700 text-stone-500'}`}>
              <Zap className="w-4 h-4 md:w-5 md:h-5" />
            </div>
            <div className="text-left">
              <span className={`block text-[10px] md:text-xs font-black uppercase tracking-widest ${preferences.budgetFriendly ? 'text-emerald-600' : 'text-stone-400'}`}>{t.budget}</span>
            </div>
          </div>
          <div className={`w-10 md:w-12 h-5 md:h-6 rounded-full relative transition-all ${preferences.budgetFriendly ? 'bg-emerald-600' : 'bg-stone-300 dark:bg-stone-600'}`}>
            <div className={`absolute top-0.5 md:top-1 w-4 h-4 bg-white rounded-full transition-all ${preferences.budgetFriendly ? 'left-5 md:left-7' : 'left-1'}`} />
          </div>
        </button>
      </div>
    </div>
  );
};

export default PreferencePanel;
