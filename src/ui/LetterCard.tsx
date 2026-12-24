import { useEffect, useRef, useState } from 'react';
import { config } from '@/config';
import { STRINGS, type Lang } from '@/strings';
import { useAppStore } from '@/store';
import { audioEngine } from '@/audio/engine';
import { Modal } from '@/ui/Modal';
import { IconDownload, IconReplay, IconSpark } from '@/ui/Icons';
import { downloadKeepsakeCard } from '@/ui/keepsakeExport';

interface LetterCardProps {
  lang: Lang;
  onClose: () => void;
  onWatchAgain: () => void;
  onReplay: () => void;
}

function CornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg
      className={`letter-corner letter-corner-${position}`}
      viewBox="0 0 36 36"
      width="26"
      height="26"
      aria-hidden="true"
    >
      <path
        d="M2 2 H28 V7 H14 V14 H20 V10 H24 V18 H10 V24 H14 V28 H7 V14 H2 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="miter"
      />
      <path
        d="M5 5 H18 M5 5 V18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        opacity="0.7"
      />
    </svg>
  );
}

export function LetterCard({
  lang,
  onClose,
  onWatchAgain,
  onReplay,
}: LetterCardProps) {
  const copy = STRINGS[lang];
  const currentFortuneId = useAppStore((s) => s.currentFortuneId);
  const openedLanternCount = useAppStore((s) => s.openedWishIds.length);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingVoice, setPlayingVoice] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      audioEngine.resumeMusicAfterMic();
    };
  }, []);

  const handleToggleVoice = () => {
    if (!config.hasVoiceMessage) return;
    if (playingVoice && audioRef.current) {
      audioRef.current.pause();
      setPlayingVoice(false);
      audioEngine.resumeMusicAfterMic();
      return;
    }
    const audio = audioRef.current ?? new Audio('/audio/voice.mp3');
    audioRef.current = audio;
    audio.onended = () => {
      setPlayingVoice(false);
      audioEngine.resumeMusicAfterMic();
    };
    audio.onerror = () => {
      setPlayingVoice(false);
      setVoiceUnavailable(true);
      audioEngine.resumeMusicAfterMic();
    };
    audioEngine.pauseMusicForMic();
    audio
      .play()
      .then(() => {
        setVoiceUnavailable(false);
        setPlayingVoice(true);
      })
      .catch(() => {
        setPlayingVoice(false);
        setVoiceUnavailable(true);
        audioEngine.resumeMusicAfterMic();
      });
  };

  const handleSaveKeepsake = async () => {
    if (savingCard) return;
    setSavingCard(true);
    setSavedNotice(false);
    try {
      await downloadKeepsakeCard({
        lang,
        fortuneId: currentFortuneId,
        openedLanternCount,
      });
      setSavedNotice(true);
    } finally {
      setSavingCard(false);
    }
  };

  const externalActions = (
    <div className="letter-external-actions">
      {voiceUnavailable && (
        <p role="status" className="letter-external-notice letter-notice-warn">
          {copy.finale.voiceMissing}
        </p>
      )}
      {savedNotice && (
        <p role="status" className="letter-external-notice letter-notice-ok">
          {copy.finale.keepsakeSaved}
        </p>
      )}
      <div className="letter-external-btn-row">
        {config.hasVoiceMessage && (
          <button
            type="button"
            className="btn-letter-ghost"
            onClick={handleToggleVoice}
          >
            {playingVoice ? copy.finale.pauseVoice : copy.finale.playVoice}
          </button>
        )}
        <button
          type="button"
          className="btn-letter-ghost btn-letter-ghost-accent"
          disabled={savingCard}
          onClick={() => void handleSaveKeepsake()}
          data-testid="save-keepsake-btn"
        >
          <IconDownload />
          <span>
            {savingCard
              ? copy.finale.savingKeepsake
              : copy.finale.saveKeepsake}
          </span>
        </button>
        <button
          type="button"
          className="btn-letter-ghost"
          onClick={onWatchAgain}
        >
          <IconSpark />
          <span>{copy.finale.watchAgain}</span>
        </button>
        <button
          type="button"
          className="btn-letter-ghost"
          onClick={onReplay}
        >
          <IconReplay />
          <span>{copy.finale.replay}</span>
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      titleId="letter-card-title"
      closeLabel={copy.close}
      onClose={onClose}
      className="letter-card"
      footerOutside={externalActions}
    >
      <div className="letter-scroll-rod letter-scroll-rod-top" aria-hidden="true" />
      <div className="letter-scroll-rod letter-scroll-rod-bottom" aria-hidden="true" />

      <CornerOrnament position="tl" />
      <CornerOrnament position="tr" />
      <CornerOrnament position="bl" />
      <CornerOrnament position="br" />

      <article className="letter-body">
        <header className="letter-top-meta">
          <h2 id="letter-card-title" className="letter-main-title">
            {copy.finale.letterHeading}
          </h2>
          <div className="letter-ornament-divider" aria-hidden="true">
            <span className="letter-ornament-line" />
            <span className="letter-ornament-diamond">✦</span>
            <span className="letter-ornament-line" />
          </div>
        </header>

        <p className="letter-salutation">{copy.finale.letterGreeting}</p>

        <div className="letter-prose">
          {copy.finale.letterParagraphs.map((para, idx) => (
            <p
              key={idx}
              className={idx === 0 && lang === 'en' ? 'letter-opening-para' : undefined}
            >
              {para}
            </p>
          ))}
        </div>

        <div className="letter-motto">
          <p className="letter-motto-zh">{copy.finale.mottoZh}</p>
          <p className="letter-motto-en">{copy.finale.mottoEn}</p>
        </div>

        <div className="letter-signoff-row">
          <div className="wax-seal-medallion" aria-hidden="true">
            <span>福</span>
          </div>
          <p className="letter-sig">— {config.fromName}</p>
        </div>
      </article>
    </Modal>
  );
}
