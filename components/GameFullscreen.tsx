"use client";
import { useEffect, useState, type RefObject } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { useI18n } from './LanguageProvider';

export default function GameFullscreen({ target, onChange }: {
  target: RefObject<HTMLDivElement | null>;
  onChange: (active: boolean) => void;
}) {
  const { t } = useI18n();
  const [active, setActive] = useState(false);
  const [immersive, setImmersive] = useState(false);
  useEffect(() => {
    const sync = () => {
      const open = document.fullscreenElement === target.current;
      setActive(open); setImmersive(false); onChange(open);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        setActive(false); setImmersive(false); onChange(false);
      }
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('keydown', escape);
      onChange(false);
      if (document.fullscreenElement === target.current) void document.exitFullscreen().catch(() => {});
    };
  }, [target, onChange]);
  async function toggle() {
    if (active) {
      if (document.fullscreenElement === target.current) {
        try { await document.exitFullscreen(); } catch { return; }
      }
      setActive(false); setImmersive(false); onChange(false);
      return;
    }
    if (document.fullscreenEnabled && target.current?.requestFullscreen) {
      try { await target.current.requestFullscreen(); return; } catch { /* Use the responsive immersive view. */ }
    }
    setActive(true); setImmersive(true); onChange(true);
  }
  return <div className="fullscreen-control">
    <button className="button ghost" onClick={toggle} aria-pressed={active}>
      {active ? <Minimize size={19}/> : <Maximize size={19}/>}
      {t(active ? 'Sair do mapa ampliado' : 'Ampliar mapa')}
    </button>
    {immersive && <small role="status">{t('Modo imersivo: seu navegador mantém a barra de navegação.')}</small>}
  </div>;
}
