import { useState } from 'react';
import type { PlayerData, ThemeMeta } from '../types';
import { formatScore, modeLabel } from '../utils/storage';
import { TrophyIcon } from './PixelIcons';

interface LeaderboardModalProps {
  player: PlayerData;
  themes: ThemeMeta[];
  onClose: () => void;
  onResetData: () => void;
}

export function LeaderboardModal({
  player,
  themes,
  onClose,
  onResetData,
}: LeaderboardModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Récords y estadísticas">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title-row">
            <TrophyIcon size={24} />
            <h2 className="pixel-font txt-org">HALL OF FAME</h2>
          </div>
          <button type="button" className="btn-mini pixel-font" onClick={onClose}>
            ✕ CERRAR
          </button>
        </div>

        <p className="modal-note">
          Tus récords y progreso se guardan automáticamente en este navegador (localStorage).
        </p>

        {/* Top Local Scores */}
        <h3 className="pixel-font sub-heading txt-cyan">TOP PUNTUACIONES</h3>
        {player.records.length === 0 ? (
          <div className="empty-box">Todavía no has completado ninguna partida. ¡Dale a jugar!</div>
        ) : (
          <div className="records-table-wrap">
            <table className="records-table">
              <thead>
                <tr>
                  <th className="pixel-font">#</th>
                  <th className="pixel-font">1P</th>
                  <th className="pixel-font">MODO</th>
                  <th className="pixel-font">SCORE</th>
                  <th className="pixel-font">ACIERTOS</th>
                  <th className="pixel-font">NOTA</th>
                </tr>
              </thead>
              <tbody>
                {player.records.slice(0, 10).map((r, i) => (
                  <tr key={r.id}>
                    <td className="pixel-font txt-org">{i + 1}</td>
                    <td>{r.player}</td>
                    <td className="pixel-font small-cell">{modeLabel(r.mode)}</td>
                    <td className="pixel-font txt-grn">{formatScore(r.score, 6)}</td>
                    <td>
                      {r.correct}/{r.total} ({r.accuracy}%)
                    </td>
                    <td className="pixel-font txt-cyan">
                      {r.grade10 !== null ? r.grade10.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Per-Theme Accuracy */}
        <h3 className="pixel-font sub-heading txt-grn">ESTADÍSTICAS POR TEMA</h3>
        <div className="tema-breakdown">
          {themes.map((t) => {
            const st = player.themeStats[t.id];
            const pct = st && st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
            const colorClass = pct >= 70 ? 'fill-grn' : pct >= 50 ? 'fill-org' : 'fill-mag';
            return (
              <div key={t.id} className="breakdown-row">
                <span className="pixel-font bd-id">T{String(t.id).padStart(2, '0')}</span>
                <div className="bd-track">
                  <div className={`bd-fill ${colorClass}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="pixel-font bd-val">
                  {st ? `${st.correct}/${st.answered} (${pct}%)` : '—'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Danger Zone */}
        <div className="modal-footer">
          {confirmReset ? (
            <div className="confirm-reset">
              <span className="txt-mag">¿Borrar todos los récords y progreso?</span>
              <button
                type="button"
                className="btn-mini btn-danger pixel-font"
                onClick={() => {
                  onResetData();
                  setConfirmReset(false);
                }}
              >
                SÍ, BORRAR
              </button>
              <button
                type="button"
                className="btn-mini pixel-font"
                onClick={() => setConfirmReset(false)}
              >
                NO
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-mini pixel-font"
              onClick={() => setConfirmReset(true)}
            >
              RESETEAR DATOS
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
