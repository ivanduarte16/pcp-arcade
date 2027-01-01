import { useEffect } from 'react';
import { CoinIcon, DashCubeIcon, HeartIcon } from './PixelIcons';
import { DashRunner } from './DashRunner';
import { formatScore } from '../utils/storage';

interface TitleScreenProps {
  highScore: number;
  creditsPlayed: number;
  totalQuestions: number;
  uniqueQuestions: number;
  soundEnabled: boolean;
  crtEnabled: boolean;
  onStart: () => void;
  onToggleSound: () => void;
  onToggleCrt: () => void;
}

export function TitleScreen({
  highScore,
  creditsPlayed,
  totalQuestions,
  uniqueQuestions,
  soundEnabled,
  crtEnabled,
  onStart,
  onToggleSound,
  onToggleCrt,
}: TitleScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  return (
    <div className="screen title-screen">
      {/* Arcade Top HUD matching reference layout */}
      <header className="title-hud">
        <div className="hud-col hud-left">
          <div className="pixel-font hud-label-white">1P</div>
          <div className="hud-coins">
            <CoinIcon size={22} />
            <CoinIcon size={22} />
            <CoinIcon size={22} />
          </div>
        </div>

        <div className="hud-col hud-center">
          <div className="pixel-font hud-highscore-label">HIGH SCORE</div>
          <div className="pixel-font hud-highscore-val">{formatScore(highScore, 10)}</div>
        </div>

        <div className="hud-col hud-right">
          <div className="pixel-font hud-label-white">2P · MAX</div>
          <div className="hud-hearts">
            <HeartIcon filled size={20} />
            <HeartIcon filled size={20} />
            <HeartIcon filled={false} size={20} />
          </div>
        </div>
      </header>

      {/* Hero Centerpiece */}
      <main className="title-center">
        <div className="title-badge pixel-font">EI1024 · MT1024 · UJI</div>

        <div className="logo-stack">
          <div className="logo-row">
            <span className="logo-word pixel-font">PCP</span>
            <span className="logo-arrow-badge" aria-hidden="true">
              <span className="logo-arrow-up" />
              <DashCubeIcon size={36} color="#39FF14" accent="#FF0099" />
            </span>
            <span className="logo-word pixel-font">QUIZ</span>
          </div>
          <div className="logo-sub pixel-font">ARCADE EDITION</div>
        </div>

        <p className="title-tagline">
          Programación Concurrente y Paralela · <strong>{totalQuestions} preguntas</strong> del
          profesor ({uniqueQuestions} únicas) justificadas con{' '}
          <span className="txt-green">página</span> y <span className="txt-orange">cita literal</span>{' '}
          de los PDFs oficiales.
        </p>

        <div className="title-cta-wrap">
          <button type="button" className="btn-insert-coin pixel-font" onClick={onStart}>
            ▶ PRESS START ◀
          </button>
          <div className="insert-hint pixel-font">INSERT COIN · PULSA [ENTER]</div>
        </div>

        <div className="title-quick-toggles">
          <button type="button" className="chip-toggle pixel-font" onClick={onToggleSound}>
            SFX: <span className={soundEnabled ? 'txt-green' : 'txt-mag'}>{soundEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button type="button" className="chip-toggle pixel-font" onClick={onToggleCrt}>
            CRT: <span className={crtEnabled ? 'txt-green' : 'txt-mag'}>{crtEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </main>

      {/* Animated Geometry Dash Horizon Track */}
      <div className="title-horizon-area">
        <DashRunner progress={0} event="idle" eventKey={0} variant="hero" />
        <div className="horizon-glow-line" />
      </div>

      {/* Bottom Arcade Status Bar matching reference */}
      <footer className="title-footer">
        <div className="footer-loading">
          <div className="pixel-font loading-label">READY!</div>
          <div className="loading-bar-frame">
            <div className="loading-bar-fill" />
          </div>
        </div>

        <div className="footer-hearts">
          <HeartIcon filled size={24} />
          <HeartIcon filled size={24} />
          <HeartIcon filled size={24} />
          <HeartIcon filled size={24} />
          <HeartIcon filled size={24} />
        </div>

        <div className="pixel-font footer-credit">
          CREDIT {String(Math.min(99, creditsPlayed)).padStart(2, '0')}
        </div>
      </footer>
    </div>
  );
}
