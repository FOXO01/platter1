
import React from 'react';
import { List, ChefHat, Settings } from 'lucide-react';
import { View } from '../types';

interface NavbarProps {
  currentView: View;
  setView: (view: View) => void;
  t: any;
}

const Navbar: React.FC<NavbarProps> = ({ currentView, setView, t }) => {
  const tabs = [
    { id: 'fridge', icon: List, label: t.fridgeTab },
    { id: 'recipes', icon: ChefHat, label: t.recipesTab },
    { id: 'settings', icon: Settings, label: t.settingsTab },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-stone-900/95 backdrop-blur-2xl border-t border-stone-200 dark:border-stone-800 px-4 md:px-6 py-3 md:py-6 flex justify-around items-center z-50 md:bottom-8 md:left-1/2 md:-translate-x-1/2 md:max-w-xl md:rounded-[3rem] md:border md:shadow-2xl transition-all">
      {tabs.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => setView(id as any)}
          className={`flex flex-col items-center gap-1.5 md:gap-2 transition-all relative group ${
            currentView === id ? 'text-orange-600' : 'text-stone-400 dark:text-stone-700 hover:text-stone-600'
          }`}
        >
          <div className={`px-4 md:px-6 py-1 md:py-1.5 rounded-full transition-all duration-300 ${currentView === id ? 'bg-orange-100 dark:bg-orange-900/30 scale-105 md:scale-110' : 'group-hover:bg-stone-100 dark:group-hover:bg-stone-800'}`}>
            <Icon className="w-5 h-5 md:w-6 md:h-6 stroke-[2.5]" />
          </div>
          <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.15em] md:tracking-[0.2em] leading-none">{label}</span>
        </button>
      ))}
    </nav>
  );
};

export default Navbar;
