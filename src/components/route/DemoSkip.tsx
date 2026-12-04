// Faqat DEMO-hisob: bo'limni bir bosishda namunaviy javob bilan o'tkazish (hakamlarga funksiyani tez ko'rsatish uchun).
import React from 'react';
import { Zap } from 'lucide-react';
import { DEMO_LOGIN, useCurrentUser } from '../../auth/authStore';

export function useIsDemo(): boolean {
  const user = useCurrentUser();
  return user?.login === DEMO_LOGIN;
}

export const DemoSkip: React.FC<{ onClick: () => void; label?: string; title?: string }> = ({ onClick, label = 'Demo', title }) => {
  const isDemo = useIsDemo();
  if (!isDemo) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? 'Faqat demo-hisob: bo‘limni namunaviy javob bilan o‘tkazish'}
      className="inline-flex items-center gap-1 h-6 px-2 rounded-full border border-amber-400/50 bg-amber-400/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold whitespace-nowrap hover:bg-amber-400/25 cursor-pointer transition-colors"
    >
      <Zap className="w-3 h-3" /> {label}
    </button>
  );
};
