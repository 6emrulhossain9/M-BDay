import { STRINGS } from '@/strings';
import { useAppStore } from '@/store';
import { audioEngine } from '@/audio/engine';
import { IconSoundOff, IconSoundOn } from '@/ui/Icons';

export function Controls() {
  const lang = useAppStore((s) => s.lang);
  const muted = useAppStore((s) => s.muted);
  const setLang = useAppStore((s) => s.setLang);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const copy = STRINGS[lang];

  const handleMute = () => {
    const nextMuted = !muted;
    audioEngine.setMuted(nextMuted);
    toggleMute();
  };

  return (
    <div className="top-controls" role="region" aria-label="Display and audio controls">
      <div className="ctrl-group" role="group" aria-label={copy.langToggleLabel}>
        <button
          type="button"
          className="ctrl-btn"
          aria-pressed={lang === 'en'}
          onClick={() => setLang('en')}
        >
          EN
        </button>
        <button
          type="button"
          className="ctrl-btn"
          aria-pressed={lang === 'zh'}
          onClick={() => setLang('zh')}
        >
          中文
        </button>
      </div>
      <button
        type="button"
        className="ctrl-btn ctrl-btn-icon"
        aria-label={muted ? copy.unmute : copy.mute}
        aria-pressed={muted}
        onClick={handleMute}
      >
        {muted ? <IconSoundOff /> : <IconSoundOn />}
      </button>
    </div>
  );
}
