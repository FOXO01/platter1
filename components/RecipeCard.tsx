
import React, { useState } from 'react';
import { Recipe, Difficulty, Theme } from '../types';
import { Clock, Users, Flame, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, ShoppingBag, Zap, Target, MessageSquare } from 'lucide-react';

interface RecipeCardProps {
  recipe: Recipe;
  t: any;
  theme: Theme;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, t, theme }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const difficultyColor = {
    [Difficulty.EASY]: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400',
    [Difficulty.MEDIUM]: 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400',
    [Difficulty.HARD]: 'bg-rose-100 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400',
  };

  const difficultyLabels: Record<string, string> = {
    [Difficulty.EASY]: t.difficultyEasy,
    [Difficulty.MEDIUM]: t.difficultyMedium,
    [Difficulty.HARD]: t.difficultyHard,
  };

  return (
    <div className={`rounded-3xl md:rounded-[3rem] overflow-hidden border transition-all duration-500 hover:shadow-2xl group ${theme === 'dark' ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-100 shadow-xl shadow-stone-200/50'}`}>
      <div className="p-5 md:p-12">
        <div className="flex justify-between items-start mb-5 md:mb-8">
          <div className="space-y-2 md:space-y-4">
            <h3 className="text-xl md:text-4xl font-black leading-tight tracking-tighter group-hover:text-orange-600 transition-colors">{recipe.name}</h3>
            <div className="flex flex-wrap gap-1.5 md:gap-2">
              <span className={`inline-block px-3 md:px-4 py-1 md:py-1.5 rounded-lg md:rounded-xl text-[8px] md:text-[10px] font-black uppercase tracking-widest ${difficultyColor[recipe.difficulty] || difficultyColor[Difficulty.EASY]}`}>
                {difficultyLabels[recipe.difficulty] || t.difficultyEasy}
              </span>
              {recipe.isBudgetFriendly && (
                <span className={`flex items-center gap-1 text-[8px] md:text-[10px] px-3 md:px-4 py-1 md:py-1.5 rounded-lg md:rounded-xl font-black uppercase tracking-widest ${theme === 'dark' ? 'bg-stone-800 text-stone-500' : 'bg-stone-100 text-stone-500'}`}>
                  <ShoppingBag className="w-3 md:w-3.5 h-3 md:h-3.5" /> {t.budget}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:gap-8 mb-6 md:mb-10">
          <div className={`p-3 md:p-5 rounded-2xl md:rounded-3xl text-center space-y-1 md:space-y-2 ${theme === 'dark' ? 'bg-stone-800/50' : 'bg-stone-50'}`}>
            <Clock className="w-4 h-4 md:w-5 md:h-5 mx-auto text-orange-500" />
            <div className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-stone-400">{t.time}</div>
            <div className="text-xs md:text-base font-black">{recipe.cookingTime} min</div>
          </div>
          <div className={`p-3 md:p-5 rounded-2xl md:rounded-3xl text-center space-y-1 md:space-y-2 ${theme === 'dark' ? 'bg-stone-800/50' : 'bg-stone-50'}`}>
            <Flame className="w-4 h-4 md:w-5 md:h-5 mx-auto text-rose-500" />
            <div className="text-[8px] md:text-[10px] font-black uppercase tracking-widest text-stone-400">{t.calories}</div>
            <div className="text-xs md:text-base font-black">{recipe.calories} kcal</div>
          </div>
        </div>

        <button 
          onClick={() => setIsExpanded(!isExpanded)}
          className={`w-full flex items-center justify-between p-4 md:p-5 rounded-xl md:rounded-2xl font-black transition-all text-xs md:text-sm ${isExpanded ? 'bg-orange-600 text-white' : 'bg-stone-100 dark:bg-stone-800 hover:bg-orange-600 hover:text-white'}`}
        >
          <span>{isExpanded ? t.hideDetails : t.viewMethod}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4 md:w-5 md:h-5" /> : <ChevronDown className="w-4 h-4 md:w-5 md:h-5" />}
        </button>

        {isExpanded && (
          <div className="mt-6 md:mt-10 space-y-6 md:space-y-10 animate-in slide-in-from-top-4 duration-300">
            <div className="space-y-4 md:space-y-6">
              <h4 className="text-lg md:text-2xl font-black flex items-center gap-2 md:gap-3">
                <Zap className="w-5 h-5 md:w-6 md:h-6 text-orange-600" />
                {t.method}
              </h4>
              <ol className="space-y-4 md:space-y-6">
                {recipe.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 md:gap-5 items-start">
                    <span className="flex-shrink-0 w-6 h-6 md:w-8 md:h-8 rounded-lg md:rounded-2xl bg-orange-100 dark:bg-orange-900/30 text-orange-600 flex items-center justify-center font-black text-[10px] md:text-xs">
                      {i + 1}
                    </span>
                    <p className="text-xs md:text-base text-stone-600 dark:text-stone-300 leading-relaxed font-medium">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            {recipe.substitutions && recipe.substitutions.length > 0 && (
              <div className="space-y-4 md:space-y-6 pt-6 md:pt-10 border-t border-stone-100 dark:border-stone-800">
                <h4 className="text-lg md:text-2xl font-black flex items-center gap-2 md:gap-3">
                  <AlertCircle className="w-5 h-5 md:w-6 md:h-6 text-amber-500" />
                  {t.substitutions}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                  {recipe.substitutions.map((sub, i) => (
                    <div key={i} className="p-4 md:p-5 rounded-2xl md:rounded-3xl bg-stone-50 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-700">
                      <div className="text-[8px] md:text-[10px] font-black uppercase text-stone-400 mb-0.5 md:mb-1">{sub.ingredient}</div>
                      <div className="font-bold text-xs md:text-sm text-orange-600">{t.swap}: {sub.replacement}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecipeCard;
