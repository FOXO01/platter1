
import React, { useState, useEffect } from 'react';
import { CHEF_QUOTES } from '../constants/quotes';
import { Sparkles, Quote } from 'lucide-react';
import { Theme, Language } from '../types';

interface ChefQuoteBannerProps {
  theme: Theme;
  language: Language;
}

const ChefQuoteBanner: React.FC<ChefQuoteBannerProps> = ({ theme, language }) => {
  const [quoteIndex, setQuoteIndex] = useState(() => Math.floor(Math.random() * CHEF_QUOTES.length));

  const quote = CHEF_QUOTES[quoteIndex];
  const translatedText = quote.translations[language] || quote.translations['en'];
  const isDark = theme === 'dark';

  return (
    <div className={`relative overflow-hidden p-4 md:p-8 rounded-2xl md:rounded-[2.5rem] transition-all duration-500 ${isDark ? 'bg-stone-900 border border-stone-800' : 'bg-stone-950 border border-stone-800 shadow-xl shadow-orange-950/20'}`}>
      {/* Background Watermark */}
      <Quote className={`absolute -right-6 -bottom-6 w-24 md:w-48 h-24 md:h-48 opacity-[0.02] md:opacity-[0.03] rotate-12 transition-transform ${isDark ? 'text-white' : 'text-stone-100'}`} />
      
      <div className="relative flex items-center gap-3 md:gap-6">
        <div className="flex-shrink-0 relative group">
          <div className="w-10 h-10 md:w-16 md:h-16 rounded-xl md:rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/30 group-hover:scale-110 transition-transform duration-300">
            <Quote className="w-4 h-4 md:w-8 md:h-8 text-white" />
          </div>
          <div className="absolute -top-0.5 -right-0.5 bg-white dark:bg-stone-900 p-0.5 rounded-full shadow-sm">
            <Sparkles className="w-2 h-2 md:w-3 md:h-3 text-orange-500 animate-pulse" />
          </div>
        </div>

        {/* Content */}
        <div className="space-y-0.5 md:space-y-1 flex-1">
          <div className="flex items-center gap-1.5 md:gap-2">
             <span className="text-[7px] md:text-[10px] font-black uppercase tracking-[0.2em] text-orange-500">
               {language === 'ar' ? 'إلهام' : 'Inspiration'}
             </span>
          </div>
          <h4 className={`text-xs md:text-2xl font-black text-white leading-tight tracking-tight ${language === 'ar' ? 'font-arabic font-black text-sm md:text-3xl' : ''}`}>
             "{translatedText}"
          </h4>
          <p className="text-stone-400 text-[8px] md:text-xs font-bold italic opacity-60">
            — {quote.author}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ChefQuoteBanner;
