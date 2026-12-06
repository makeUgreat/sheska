import { type ReactNode } from 'react';

export function SealVeil({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <div className={`absolute inset-0 z-20 flex items-center justify-center backdrop-saturate-[.55] ${className}`}>{children}</div>;
}
