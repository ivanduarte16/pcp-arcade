import { useMemo } from 'react';
import { DashCubeIcon, SpikeIcon } from './PixelIcons';

interface DashRunnerProps {
  /** Progress percentage from 0 to 100 */
  progress: number;
  /** Brief animation event when answering */
  event: 'idle' | 'jump' | 'explode';
  /** Trigger key so animations replay cleanly on consecutive answers */
  eventKey: number;
  /** Compact inline variant for GameScreen vs hero variant for TitleScreen */
  variant?: 'hero' | 'track';
  labelLeft?: string;
  labelRight?: string;
}

const EXPLODE_PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const dist = 24 + (i % 3) * 14;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    color: i % 3 === 0 ? '#FF0099' : i % 3 === 1 ? '#FF7A00' : '#39FF14',
  };
});

export function DashRunner({
  progress,
  event,
  eventKey,
  variant = 'track',
  labelLeft,
  labelRight,
}: DashRunnerProps) {
  const clamped = Math.max(0, Math.min(100, progress));

  const spikes = useMemo(() => {
    if (variant === 'hero') return [26, 52, 76];
    return [18, 38, 60, 82];
  }, [variant]);

  if (variant === 'hero') {
    return (
      <div className="hero-dash-lane" aria-hidden="true">
        <div className="hero-dash-track">
          <div className="hero-dash-cube-runner">
            <div className="hero-cube-spin">
              <DashCubeIcon size={34} color="#39FF14" accent="#FF0099" />
            </div>
          </div>
          {spikes.map((pos) => (
            <div key={pos} className="hero-spike" style={{ left: `${pos}%` }}>
              <SpikeIcon size={22} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="gd-track-wrap">
      <div className="gd-track-meta">
        <span>{labelLeft ?? 'PROGRESS'}</span>
        <span className="gd-track-pct">{Math.round(clamped)}%</span>
        <span>{labelRight ?? 'GOAL'}</span>
      </div>
      <div className="gd-track-bar">
        <div className="gd-track-fill" style={{ width: `${clamped}%` }} />
        {spikes.map((pos) => (
          <div
            key={pos}
            className="gd-track-spike"
            style={{ left: `${pos}%` }}
            aria-hidden="true"
          >
            <SpikeIcon size={12} />
          </div>
        ))}
        <div
          className="gd-runner-anchor"
          style={{ left: `clamp(0px, calc(${clamped}% - 12px), calc(100% - 24px))` }}
        >
          <div
            key={eventKey}
            className={`gd-runner-cube ${
              event === 'jump' ? 'is-jumping' : event === 'explode' ? 'is-exploding' : ''
            }`}
          >
            <DashCubeIcon size={24} color={event === 'explode' ? '#FF0099' : '#39FF14'} accent="#FF7A00" />
          </div>
          {event === 'explode' && (
            <div key={`exp-${eventKey}`} className="gd-explode-burst" aria-hidden="true">
              {EXPLODE_PARTICLES.map((p) => (
                <span
                  key={p.id}
                  className="gd-particle"
                  style={
                    {
                      '--tx': p.tx,
                      '--ty': p.ty,
                      background: p.color,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
