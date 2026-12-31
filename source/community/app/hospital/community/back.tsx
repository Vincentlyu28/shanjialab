'use client';
import { ArrowLeft } from 'lucide-react';
export function Back({ fallback = '/hospital/', className }: { fallback?: string; className?: string }) {
  return (
    <a
      className={className}
      href={fallback}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        const nav = (window as Window & { navigation?: { canGoBack: boolean } }).navigation;
        const internal = document.referrer.startsWith(location.origin + '/') || !!history.state?.sjStep;
        if (nav?.canGoBack ?? (history.length > 1 && internal)) {
          e.preventDefault();
          history.back();
        }
      }}
    >
      <ArrowLeft size={16} />
      返回上一步
    </a>
  );
}
