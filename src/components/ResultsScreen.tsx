import { useState } from 'react';
import type { AnswerRecord, GameMode, Question } from '../types';
import { calculateExamGrade10, formatCitationSource } from '../utils/quizEngine';
import { formatScore, modeLabel } from '../utils/storage';
import { DashCubeIcon, SkullIcon, TrophyIcon } from './PixelIcons';

interface ResultsScreenProps {
  mode: GameMode;
  playerTag: string;
  score: number;
  correct: number;
  wrong: number;
  blank: number;
  errorPenalty: number;
  total: number;
  maxStreak: number;
  elapsedSec: number;
  answers: AnswerRecord[];
  questionsUsed: Question[];
  gameOver: boolean;
  timeExpired: boolean;
  isNewGlobalHigh: boolean;
  isNewModeHigh: boolean;
  onPlayAgain: () => void;
  onReviewMistakes: () => void;
  onBackToMenu: () => void;
}

export function ResultsScreen({
  mode,
  playerTag,
  score,
  correct,
  wrong,
  blank,
  errorPenalty,
  total,
  maxStreak,
  elapsedSec,
  answers,
  questionsUsed,
  gameOver,
  timeExpired,
  isNewGlobalHigh,
  isNewModeHigh,
  onPlayAgain,
  onReviewMistakes,
  onBackToMenu,
}: ResultsScreenProps) {
  const [copied, setCopied] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const grade10 = calculateExamGrade10(correct, wrong, total, errorPenalty);
  const passed = grade10 >= 5;

  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Group stats by tema
  const byTema = new Map<number, { title: string; correct: number; total: number }>();
  const qMap = new Map(questionsUsed.map((q) => [q.id, q]));
  for (const a of answers) {
    const q = qMap.get(a.questionId);
    const cur = byTema.get(a.tema) ?? {
      title: q?.temaTitle ?? `Tema ${a.tema}`,
      correct: 0,
      total: 0,
    };
    cur.total += 1;
    if (a.isCorrect) cur.correct += 1;
    byTema.set(a.tema, cur);
  }
  const temaRows = Array.from(byTema.entries()).sort((a, b) => a[0] - b[0]);

  const wrongAnswers = answers.filter((a) => !a.isCorrect);

  const handleShare = async () => {
    const shareText = [
      `🎮 PCP ARCADE — ${modeLabel(mode)}`,
      `👤 ${playerTag}`,
      `🏆 SCORE: ${score}${isNewGlobalHigh ? ' (NEW RECORD!)' : ''}`,
      mode === 'exam40'
        ? `📝 NOTA: ${grade10.toFixed(2)}/10 (${correct}✓ ${wrong}✗ ${blank}○${
            errorPenalty > 0 ? `, -${errorPenalty}/fallo` : ''
          })`
        : `✅ ${correct}✓ ${wrong}✗${blank > 0 ? ` ${blank}○` : ''} (${accuracy}%)`,
      `🔥 Racha máx: ${maxStreak} · ⏱ ${timeStr}`,
      window.location.href,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="screen results-screen">
      <div className="results-banner">
        <div className="results-icon">
          {gameOver ? (
            <SkullIcon size={54} />
          ) : isNewGlobalHigh || passed ? (
            <TrophyIcon size={54} />
          ) : (
            <DashCubeIcon size={54} color="#FF7A00" accent="#FF0099" />
          )}
        </div>
        <h1
          className={`pixel-font results-title ${
            gameOver ? 'txt-mag' : passed ? 'txt-grn' : 'txt-org'
          }`}
        >
          {gameOver ? 'GAME OVER' : passed ? 'STAGE CLEAR!' : 'TRY AGAIN!'}
        </h1>
        {(isNewGlobalHigh || isNewModeHigh) && (
          <div className="new-record-pill pixel-font">
            ★ {isNewGlobalHigh ? 'NEW GLOBAL HIGH SCORE!' : 'NEW MODE RECORD!'} ★
          </div>
        )}
        {timeExpired && (
          <div className="new-record-pill pixel-font" style={{ background: '#ff0099', color: '#fff', marginLeft: 8 }}>
            ⏱ TIEMPO MÁXIMO AGOTADO (60 MIN)
          </div>
        )}
        <div className="pixel-font results-mode-sub">
          {modeLabel(mode)} · {playerTag}
        </div>
      </div>

      {/* Main Metrics Grid */}
      <section className="results-stats-grid">
        <div className="res-stat border-org">
          <div className="pixel-font stat-k">SCORE FINAL</div>
          <div className="pixel-font res-val txt-org">{formatScore(score, 8)}</div>
        </div>
        <div className={`res-stat ${passed ? 'border-grn' : 'border-mag'}`}>
          <div className="pixel-font stat-k">NOTA / 10</div>
          <div className={`pixel-font res-val ${passed ? 'txt-grn' : 'txt-mag'}`}>
            {grade10.toFixed(2)}
          </div>
          {errorPenalty > 0 && (
            <div className="grade-formula">
              {correct}✓ − {wrong}✗×{errorPenalty} | {blank}○
            </div>
          )}
        </div>
        <div className="res-stat border-cyan">
          <div className="pixel-font stat-k">RESUMEN</div>
          <div className="pixel-font res-val txt-cyan">
            {correct}✓ · {wrong}✗{blank > 0 ? ` · ${blank}○` : ''}
          </div>
          <div className="grade-formula">{accuracy}% acierto</div>
        </div>
        <div className="res-stat border-mag">
          <div className="pixel-font stat-k">RACHA / TIEMPO</div>
          <div className="pixel-font res-val txt-white">
            x{maxStreak} · {timeStr}
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="results-actions">
        <button type="button" className="btn-play btn-play-grn pixel-font" onClick={onPlayAgain}>
          ► JUGAR DE NUEVO
        </button>
        {wrongAnswers.length > 0 && (
          <button
            type="button"
            className="btn-play btn-play-mag pixel-font"
            onClick={onReviewMistakes}
          >
            ↺ REPASAR {blank > 0 ? 'FALLOS Y BLANCOS' : 'FALLOS'} ({wrongAnswers.length})
          </button>
        )}
        <button type="button" className="btn-play btn-play-org pixel-font" onClick={handleShare}>
          {copied ? '✓ COPIADO!' : '📋 COMPARTIR SCORE'}
        </button>
        <button type="button" className="btn-play btn-play-cyan pixel-font" onClick={onBackToMenu}>
          ◄ MENÚ PRINCIPAL
        </button>
      </div>

      {/* Breakdown by Theme */}
      {temaRows.length > 0 && (
        <section className="results-panel">
          <h2 className="pixel-font panel-title txt-cyan">DESGLOSE POR TEMA</h2>
          <div className="tema-breakdown">
            {temaRows.map(([tId, info]) => {
              const pct = Math.round((info.correct / info.total) * 100);
              const colorClass = pct >= 70 ? 'fill-grn' : pct >= 50 ? 'fill-org' : 'fill-mag';
              return (
                <div key={tId} className="breakdown-row">
                  <span className="pixel-font bd-id">T{String(tId).padStart(2, '0')}</span>
                  <div className="bd-track">
                    <div className={`bd-fill ${colorClass}`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="pixel-font bd-val">
                    {info.correct}/{info.total} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Review Failed & Blank Questions */}
      {wrongAnswers.length > 0 && (
        <section className="results-panel">
          <h2 className="pixel-font panel-title txt-mag">
            {blank > 0
              ? `REVISIÓN DE FALLOS Y BLANCOS (${wrong}✗ · ${blank}○)`
              : `REVISIÓN DE FALLOS (${wrong})`}
          </h2>
          <div className="mistakes-list">
            {wrongAnswers.map((a) => {
              const q = qMap.get(a.questionId);
              if (!q) return null;
              const isOpen = expandedId === a.questionId;
              return (
                <div key={a.questionId} className="mistake-item">
                  <button
                    type="button"
                    className="mistake-head"
                    onClick={() => setExpandedId(isOpen ? null : a.questionId)}
                  >
                    <span className="pixel-font mistake-id">
                      T{String(q.tema).padStart(2, '0')}·P{String(q.number).padStart(2, '0')}
                    </span>
                    <span
                      className={`display-font ${
                        a.isBlank ? 'mistake-tag-blank' : 'mistake-tag-wrong'
                      }`}
                    >
                      {a.isBlank ? '○ BLANCO' : '✗ FALLO'}
                    </span>
                    <span className="mistake-prompt">{q.prompt}</span>
                    <span className="pixel-font mistake-arrow">{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div className="mistake-body">
                      <p className="mistake-correct">
                        <strong>Respuesta correcta:</strong>{' '}
                        {q.correctOption.toUpperCase()}) {q.options[q.correctOption]}
                      </p>
                      {q.citations.map((cit, i) => (
                        <div key={i} className="citation-card compact">
                          <div className="citation-source">
                            <span className="pdf-chip pixel-font">{formatCitationSource(cit.pdf)}</span>
                            <span className="page-chip pixel-font">
                              Pág. {cit.pages.join(', ')}
                            </span>
                          </div>
                          <blockquote className="citation-quote">“{cit.exactQuote}”</blockquote>
                        </div>
                      ))}
                      <p className="mistake-expl">{q.explanation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
