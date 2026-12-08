import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Unobtrusive floating scroll-to-top control for long multi-day itineraries.
 */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 480);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Sayfanın başına dön"
      title="Yukarı dön"
      className="no-print rk-fade-in fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#18181B] bg-white/95 backdrop-blur-sm border border-[#E5E0D8] rounded-full shadow-[0_8px_20px_-6px_rgba(24,24,27,0.2)] hover:border-[#1E4D3B]/50 hover:text-[#1E4D3B] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 cursor-pointer"
    >
      <ArrowUp className="w-3.5 h-3.5 text-[#1E4D3B]" aria-hidden="true" />
      <span className="hidden sm:inline">Yukarı</span>
    </button>
  );
}
