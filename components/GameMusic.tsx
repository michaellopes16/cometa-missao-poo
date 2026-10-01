"use client";
import { useEffect, useRef, useState } from 'react';
import { Music2, Volume2, VolumeX, SkipForward, SlidersHorizontal } from 'lucide-react';
import { MUSIC_TRACKS, musicVolume, shuffledTracks } from '@/lib/music';
import { useI18n } from './LanguageProvider';

export default function GameMusic() {
  const { t } = useI18n();
  const audio = useRef<HTMLAudioElement>(null);
  const queue = useRef<number[]>([]);
  const current = useRef<number | undefined>(undefined);
  const enabled = useRef(false);
  const volumeRef = useRef(.22);
  const playSerial = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(.22);
  const [track, setTrack] = useState<number | null>(null);
  const [notice, setNotice] = useState('');

  function save() {
    try { localStorage.setItem('cometa-music', JSON.stringify({ enabled: enabled.current, volume: volumeRef.current })); } catch { /* Private browsing may disable storage. */ }
  }
  async function play(next = false) {
    const el = audio.current;
    if (!el || !enabled.current || document.hidden) return;
    if (current.current === undefined || next) {
      if (!queue.current.length) queue.current = shuffledTracks(current.current);
      current.current = queue.current.shift()!;
      el.src = MUSIC_TRACKS[current.current].src;
      setTrack(current.current);
    }
    el.volume = volumeRef.current;
    const serial = ++playSerial.current;
    try {
      await el.play();
      if (serial !== playSerial.current) return;
      if (!enabled.current || document.hidden) { el.pause(); return; }
      setPlaying(true); setNotice('');
    } catch {
      if (serial === playSerial.current) { setPlaying(false); setNotice('Toque em Ativar música para começar.'); }
    }
  }
  useEffect(() => {
    const el = audio.current;
    try {
      const stored = JSON.parse(localStorage.getItem('cometa-music') ?? 'null');
      if (stored) {
        enabled.current = stored.enabled === true;
        volumeRef.current = musicVolume(stored.volume);
        setVolume(volumeRef.current);
        if (enabled.current) setNotice('Toque em Ativar música para começar.');
      }
    } catch { /* Default: music off, until requested by the player. */ }
    const visibility = () => {
      if (document.hidden) { ++playSerial.current; el?.pause(); setPlaying(false); }
      else if (enabled.current) void play();
    };
    const pagehide = () => { ++playSerial.current; el?.pause(); };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pagehide);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pagehide);
      ++playSerial.current; el?.pause(); el?.removeAttribute('src'); el?.load();
    };
  }, []);
  function toggle() {
    enabled.current = !playing;
    save();
    if (enabled.current) void play();
    else { ++playSerial.current; audio.current?.pause(); setPlaying(false); setNotice(''); }
  }
  return <div className="game-music">
    <audio ref={audio} preload="none" onEnded={() => void play(true)}
      onError={() => { setPlaying(false); setNotice('Não foi possível tocar a música. Tente novamente.'); }}/>
    <button className="button ghost" onClick={toggle} aria-pressed={playing} aria-label={t(playing ? "Silenciar música" : "Ativar música")}>
      {playing ? <Volume2 size={19}/> : <VolumeX size={19}/>}
      <span className="music-label">{t(playing ? 'Silenciar música' : 'Ativar música')}</span>
    </button>
    <details className="music-options">
      <summary aria-label={t('Ajustar música')} title={t('Ajustar música')}><SlidersHorizontal size={19}/></summary>
      <div className="music-popover">
        <strong><Music2 size={16}/> {t('Trilha da missão')}</strong>
        <span>{track === null ? t('Instrumentais originais · ordem aleatória') : t(MUSIC_TRACKS[track].title)}</span>
        <label>{t('Volume')} <output>{Math.round(volume * 100)}%</output>
          <input type="range" min="0" max="1" step="0.01" value={volume} onChange={e => {
            const v = musicVolume(e.target.value); volumeRef.current = v; setVolume(v);
            if (audio.current) audio.current.volume = v;
            save();
          }}/>
        </label>
        <button className="button ghost" disabled={!playing} onClick={() => void play(true)}><SkipForward size={17}/>{t('Próxima música')}</button>
      </div>
    </details>
    {notice && <span className="music-notice" role="status">{t(notice)}</span>}
  </div>;
}
