
import React from 'react';
import { Ingredient, Theme } from '../types';
import { X, Calendar } from 'lucide-react';

interface IngredientBadgeProps {
  ingredient: Ingredient;
  theme: Theme;
  onRemove: () => void;
}

const IngredientBadge: React.FC<IngredientBadgeProps> = ({ ingredient, onRemove, theme }) => {
  return (
    <div className={`flex items-center gap-1.5 md:gap-2 pl-3 md:pl-4 pr-1.5 md:pr-2 py-1 md:py-2 rounded-xl md:rounded-2xl border transition-all hover:shadow-md ${
      ingredient.isExpiringSoon 
        ? (theme === 'dark' ? 'bg-amber-950/30 border-amber-900/50 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-800')
        : (theme === 'dark' ? 'bg-stone-900 border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700 shadow-sm')
    }`}>
      <div className="flex flex-col">
        <div className="flex items-center gap-1 md:gap-1.5 leading-tight">
          {ingredient.quantity && (
            <span className={`text-[8px] md:text-[10px] px-1 md:px-1.5 py-0.5 rounded font-black ${theme === 'dark' ? 'bg-orange-950 text-orange-400' : 'bg-orange-100 text-orange-600'}`}>
              {ingredient.quantity}
            </span>
          )}
          <span className="font-bold text-xs md:text-sm capitalize">{ingredient.name}</span>
        </div>
      </div>
      <button 
        onClick={onRemove}
        className={`p-1 md:p-1.5 rounded-full transition-colors ${theme === 'dark' ? 'hover:bg-stone-800 text-stone-700 hover:text-rose-400' : 'hover:bg-stone-100 text-stone-300 hover:text-rose-500'}`}
      >
        <X className="w-3.5 h-3.5 md:w-4 md:h-4" />
      </button>
    </div>
  );
};

export default IngredientBadge;
