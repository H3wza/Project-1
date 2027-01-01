// A small window over the page, with a title, a close button and room for anything.
import { useEffect, useRef } from 'react';

export function Popup({ title, onClose, className = '', children }: { title: string; onClose(): void; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = box.current!, was = document.activeElement as HTMLElement | null; el.showModal(); return () => was?.focus({ preventScroll: true }); }, []);
  return (
    <dialog ref={box} className={`popup ${className}`} aria-label={title} onKeyDown={e => e.stopPropagation()} onCancel={e => { if (e.target !== box.current) return; e.preventDefault(); onClose(); }} onClick={e => { if (e.target === box.current) onClose(); }}>
      <div className="popup-in">
        <h2 tabIndex={-1} autoFocus>{title}</h2>
        <button type="button" className="shut" aria-label="Close" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        {children}
      </div>
    </dialog>
  );
}
