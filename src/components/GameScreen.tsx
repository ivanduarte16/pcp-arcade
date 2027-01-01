import { useEffect, useRef, useState } from 'react';
import type {
  AnswerRecord,
  GameConfig,
  OptionKey,
  PresentedQuestion,
  Question,
} from '../types';
import {
  calculateExamGrade10,
  calculatePoints,
  formatCitationSource,
  getComboMultiplier,
  getExamDurationSeconds,
  getInitialLives,
  getQuestionTimerSeconds,
  presentQuestion,
} from '../utils/quizEngine';
import { formatScore, modeLabel } from '../utils/storage';
import {
  playBlank,
  playComboUp,
  playCorrect,
  playTickUrgent,
  playWrong,
} from '../utils/sound';
import { CodeBlock } from './CodeBlock';
import { DashRunner } from './DashRunner';
import { BoltIcon, HeartIcon } from './PixelIcons';

const OPTION_SLOTS: OptionKey[] = ['a', 'b', 'c'];

interface GameScreenProps {
  config: GameConfig;
  deck: Question[];
  highScore: number;
  soundEnabled: boolean;
  initialState?: {
    currentIndex: number;
    score: number;
    correct: number;
    wrong: number;
    blank: number;
    streak: number;
    maxStreak: number;
    answers: AnswerRecord[];
    elapsedSec: number;
  };
  onAnswerRecorded: (questionId: string, tema: number, isCorrect: boolean, isBlank?: boolean) => void;
  onMaestroCheckpoint: (state: {
    questionIds: string[];
    currentIndex: number;
    score: number;
    correct: number;
    wrong: number;
    blank: number;
    streak: number;
    maxStreak: number;
    answers: AnswerRecord[];
    elapsedSec: number;
  }) => void;
  onFinish: (summary: {
    score: number;
    correct: number;
    wrong: number;
    blank: number;
    total: number;
    maxStreak: number;
    elapsedSec: number;
    answers: AnswerRecord[];
    gameOver: boolean;
    timeExpired: boolean;
    questionsUsed: Question[];
  }) => void;
  onQuitToMenu: () => void;
  onToggleSound: () => void;
}

function formatPagesLabel(pdf: string, pages: number[], totalPages: number | null): string {
  const isTheory = pdf.startsWith('t_t');
  if (pages.length === 1) {
    return isTheory && totalPages
      ? `Pág. ${pages[0]}/${totalPages}`
      : `Pág. ${pages[0]}`;
  }
  return isTheory && totalPages
    ? `Págs. ${pages.join(', ')} (de ${totalPages})`
    : `Págs. ${pages.join(', ')}`;
}

export function GameScreen({
  config,
  deck,
  highScore,
  soundEnabled,
  initialState,
  onAnswerRecorded,
  onMaestroCheckpoint,
  onFinish,
  onQuitToMenu,
  onToggleSound,
}: GameScreenProps) {
  const initialLives = getInitialLives(config.mode, config.examWithLives, config.survivalDifficulty);
  const timerTotalSec = getQuestionTimerSeconds(config.mode, config.survivalDifficulty);
  const examDurationSec = getExamDurationSeconds(config);
  const allowBlank = config.mode !== 'survival';

  const [currentIndex, setCurrentIndex] = useState(initialState?.currentIndex ?? 0);
  const [presented, setPresented] = useState<PresentedQuestion>(() =>
    presentQuestion(deck[initialState?.currentIndex ?? 0], config.shuffleOptions)
  );
  const [selectedSlot, setSelectedSlot] = useState<OptionKey | null>(null);
  const [answered, setAnswered] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [isBlankAnswer, setIsBlankAnswer] = useState(false);

  const [score, setScore] = useState(initialState?.score ?? 0);
  const [correct, setCorrect] = useState(initialState?.correct ?? 0);
  const [wrong, setWrong] = useState(initialState?.wrong ?? 0);
  const [blank, setBlank] = useState(initialState?.blank ?? 0);
  const [streak, setStreak] = useState(initialState?.streak ?? 0);
  const [maxStreak, setMaxStreak] = useState(initialState?.maxStreak ?? 0);
  const [lives, setLives] = useState<number | null>(initialLives);
  const [answers, setAnswers] = useState<AnswerRecord[]>(initialState?.answers ?? []);
  const [elapsedSec, setElapsedSec] = useState(initialState?.elapsedSec ?? 0);

  const [questionTimer, setQuestionTimer] = useState<number | null>(timerTotalSec);
  const questionStartRef = useRef<number>(Date.now());
  const examExpiredRef = useRef(false);
  const [runnerEvent, setRunnerEvent] = useState<'idle' | 'jump' | 'explode'>('idle');
  const [runnerKey, setRunnerKey] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [floatingPts, setFloatingPts] = useState<{ text: string; key: number; kind: 'ok' | 'miss' | 'blank' } | null>(null);
  const justificationRef = useRef<HTMLDivElement | null>(null);

  const total = deck.length;
  const q = presented.question;
  const liveHighScore = Math.max(highScore, score);
  const multiplier = getComboMultiplier(streak);
  const progressPct = total > 0 ? ((currentIndex + (answered ? 1 : 0)) / total) * 100 : 0;
  const remainingExamSec = examDurationSec !== null ? Math.max(0, examDurationSec - elapsedSec) : null;
  const penalty = config.mode === 'exam40' ? config.errorPenalty : 0;
  const showLiveGrade = config.mode !== 'survival';
  const answeredCount = correct + wrong + blank;
  const liveGrade10 = calculateExamGrade10(correct, wrong, total, penalty);
  const paceGrade10 =
    answeredCount > 0 ? calculateExamGrade10(correct, wrong, answeredCount, penalty) : null;
  const gradeToneClass =
    liveGrade10 >= 5 ? 'is-pass' : liveGrade10 >= 2.5 ? 'is-mid' : 'is-low';

  // Overall run clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-finish when 60-minute exam countdown hits 0
  useEffect(() => {
    if (remainingExamSec === null || remainingExamSec > 0 || examExpiredRef.current) return;
    examExpiredRef.current = true;
    const finalizedAnswers = [...answers];
    const startIdx = answered ? currentIndex + 1 : currentIndex;
    let addedBlanks = 0;
    for (let i = startIdx; i < total; i++) {
      const dq = deck[i];
      if (!dq) continue;
      finalizedAnswers.push({
        questionId: dq.id,
        tema: dq.tema,
        selectedSlot: null,
        correctSlot: dq.correctOption,
        isCorrect: false,
        isBlank: true,
        pointsEarned: 0,
        timeTakenMs: 0,
      });
      addedBlanks += 1;
    }
    onFinish({
      score,
      correct,
      wrong,
      blank: blank + addedBlanks,
      total,
      maxStreak,
      elapsedSec: examDurationSec ?? elapsedSec,
      answers: finalizedAnswers,
      gameOver: false,
      timeExpired: true,
      questionsUsed: deck,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingExamSec]);

  // Per-question countdown (DEMON mode)
  useEffect(() => {
    if (timerTotalSec === null || answered) return;
    if (questionTimer === null) return;
    if (questionTimer <= 0) {
      handleSelect(null, true);
      return;
    }
    if (questionTimer <= 5) {
      playTickUrgent();
    }
    const id = window.setTimeout(() => {
      setQuestionTimer((t) => (t === null ? null : Math.max(0, t - 1)));
    }, 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionTimer, answered, timerTotalSec]);

  const handleSelect = (slot: OptionKey | null, isTimeout = false) => {
    if (answered) return;
    const isCorrect = !isTimeout && slot !== null && slot === presented.correctSlot;
    const timeTakenMs = Date.now() - questionStartRef.current;

    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextMaxStreak = Math.max(maxStreak, nextStreak);
    const pts = calculatePoints(isCorrect, nextStreak, questionTimer, timerTotalSec);
    const nextScore = score + pts;
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    const nextWrong = wrong + (isCorrect ? 0 : 1);
    const nextLives = lives !== null ? (isCorrect ? lives : Math.max(0, lives - 1)) : null;

    const rec: AnswerRecord = {
      questionId: q.id,
      tema: q.tema,
      selectedSlot: slot,
      correctSlot: presented.correctSlot,
      isCorrect,
      isBlank: false,
      pointsEarned: pts,
      timeTakenMs,
    };
    const nextAnswers = [...answers, rec];

    setSelectedSlot(slot);
    setTimedOut(isTimeout);
    setIsBlankAnswer(false);
    setAnswered(true);
    setScore(nextScore);
    setCorrect(nextCorrect);
    setWrong(nextWrong);
    setStreak(nextStreak);
    setMaxStreak(nextMaxStreak);
    setLives(nextLives);
    setAnswers(nextAnswers);
    setRunnerKey((k) => k + 1);

    if (isCorrect) {
      setRunnerEvent('jump');
      setFloatingPts({ text: `+${pts}`, key: Date.now(), kind: 'ok' });
      const prevMult = getComboMultiplier(streak);
      const newMult = getComboMultiplier(nextStreak);
      if (newMult > prevMult) {
        playComboUp();
      } else {
        playCorrect(nextStreak);
      }
    } else {
      setRunnerEvent('explode');
      setShaking(true);
      window.setTimeout(() => setShaking(false), 380);
      setFloatingPts({ text: isTimeout ? 'TIME UP!' : 'MISS!', key: Date.now(), kind: 'miss' });
      playWrong();
    }

    onAnswerRecorded(q.id, q.tema, isCorrect, false);

    if (config.mode === 'maestro' && currentIndex + 1 < total) {
      onMaestroCheckpoint({
        questionIds: deck.map((d) => d.id),
        currentIndex: currentIndex + 1,
        score: nextScore,
        correct: nextCorrect,
        wrong: nextWrong,
        blank,
        streak: nextStreak,
        maxStreak: nextMaxStreak,
        answers: nextAnswers,
        elapsedSec,
      });
    }

    window.setTimeout(() => {
      justificationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
  };

  const handleLeaveBlank = () => {
    if (answered || !allowBlank) return;
    const timeTakenMs = Date.now() - questionStartRef.current;
    const nextBlank = blank + 1;
    const rec: AnswerRecord = {
      questionId: q.id,
      tema: q.tema,
      selectedSlot: null,
      correctSlot: presented.correctSlot,
      isCorrect: false,
      isBlank: true,
      pointsEarned: 0,
      timeTakenMs,
    };
    const nextAnswers = [...answers, rec];

    setSelectedSlot(null);
    setTimedOut(false);
    setIsBlankAnswer(true);
    setAnswered(true);
    setBlank(nextBlank);
    setStreak(0);
    setAnswers(nextAnswers);
    setRunnerEvent('idle');
    setFloatingPts({ text: 'EN BLANCO (0)', key: Date.now(), kind: 'blank' });
    playBlank();

    onAnswerRecorded(q.id, q.tema, false, true);

    if (config.mode === 'maestro' && currentIndex + 1 < total) {
      onMaestroCheckpoint({
        questionIds: deck.map((d) => d.id),
        currentIndex: currentIndex + 1,
        score,
        correct,
        wrong,
        blank: nextBlank,
        streak: 0,
        maxStreak,
        answers: nextAnswers,
        elapsedSec,
      });
    }

    window.setTimeout(() => {
      justificationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
  };

  const handleNext = () => {
    if (!answered) return;
    const outOfLives = lives !== null && lives <= 0;
    const isLast = currentIndex + 1 >= total;

    if (outOfLives || isLast) {
      onFinish({
        score,
        correct,
        wrong,
        blank,
        total: config.mode === 'survival' ? answers.length : total,
        maxStreak,
        elapsedSec,
        answers,
        gameOver: outOfLives,
        timeExpired: false,
        questionsUsed: deck,
      });
      return;
    }

    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setPresented(presentQuestion(deck[nextIdx], config.shuffleOptions));
    setSelectedSlot(null);
    setTimedOut(false);
    setIsBlankAnswer(false);
    setAnswered(false);
    setQuestionTimer(timerTotalSec);
    setRunnerEvent('idle');
    setFloatingPts(null);
    questionStartRef.current = Date.now();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keyboard shortcuts: A/B/C or 1/2/3 to answer, S/0 to leave blank, Enter/Space/ArrowRight to advance
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (!answered) {
        if (key === 'a' || key === '1') {
          e.preventDefault();
          handleSelect('a');
        } else if (key === 'b' || key === '2') {
          e.preventDefault();
          handleSelect('b');
        } else if (key === 'c' || key === '3') {
          e.preventDefault();
          handleSelect('c');
        } else if ((key === 's' || key === '0') && allowBlank) {
          e.preventDefault();
          handleLeaveBlank();
        }
      } else {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleNext();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const outOfLives = lives !== null && lives <= 0;
  const isLast = currentIndex + 1 >= total;

  return (
    <div className={`screen game-screen ${shaking ? 'screen-shake' : ''}`}>
      {/* Game HUD */}
      <header className="game-hud">
        <div className="game-hud-left">
          <button type="button" className="btn-mini pixel-font" onClick={onQuitToMenu}>
            ◄ MENÚ
          </button>
          <span className="display-font mode-chip">{modeLabel(config.mode)}</span>
          <span
            className={`display-font clock-chip ${
              remainingExamSec !== null ? 'is-countdown' : 'hide-sm'
            } ${remainingExamSec !== null && remainingExamSec <= 300 ? 'is-urgent' : ''}`}
            title={remainingExamSec !== null ? 'Tiempo restante del examen (máx. 1 hora)' : 'Tiempo transcurrido'}
          >
            {remainingExamSec !== null ? `⏱ ${formatTime(remainingExamSec)}` : formatTime(elapsedSec)}
          </span>
        </div>

        <div className="game-hud-center">
          <div className="hud-stat-inline">
            <span className="display-font hud-mini-k">SCORE</span>
            <span className="display-font hud-mini-v txt-org">{formatScore(score, 6)}</span>
          </div>
          <div className="hud-stat-inline hide-md">
            <span className="display-font hud-mini-k">HI</span>
            <span className="display-font hud-mini-v txt-cyan">{formatScore(liveHighScore, 6)}</span>
          </div>
          <div className={`combo-badge display-font ${multiplier >= 3 ? 'is-fever' : ''}`}>
            <BoltIcon size={12} /> x{multiplier}
            {streak > 0 ? ` (${streak})` : ''}
          </div>
          {showLiveGrade && (
            <div
              className={`grade-chip display-font ${gradeToneClass}`}
              title={`Nota acumulada sobre ${total} preguntas: ${liveGrade10.toFixed(2)}/10${
                penalty > 0 ? ` (penaliz. -${penalty}/fallo)` : ''
              }${
                paceGrade10 !== null
                  ? ` · Ritmo sobre ${answeredCount} respondidas: ${paceGrade10.toFixed(2)}/10`
                  : ''
              }`}
            >
              NOTA {liveGrade10.toFixed(2)}
              <span className="hide-sm">/10</span>
            </div>
          )}
        </div>

        <div className="game-hud-right">
          {lives !== null && initialLives !== null ? (
            <div className="hud-hearts-compact" aria-label={`${lives} vidas restantes`}>
              {Array.from({ length: initialLives }, (_, i) => (
                <HeartIcon key={i} filled={i < lives} size={17} />
              ))}
            </div>
          ) : (
            <div className="display-font score-tally">
              <span className="txt-grn">✓{correct}</span>{' '}
              <span className="txt-mag">✗{wrong}</span>
              {blank > 0 && (
                <>
                  {' '}
                  <span className="txt-cyan">○{blank}</span>
                </>
              )}
            </div>
          )}
          <button type="button" className="btn-mini pixel-font" onClick={onToggleSound}>
            {soundEnabled ? 'SFX' : 'MUTE'}
          </button>
        </div>
      </header>

      {/* Geometry Dash Progress Track */}
      <DashRunner
        progress={progressPct}
        event={runnerEvent}
        eventKey={runnerKey}
        variant="track"
        labelLeft={`Q ${currentIndex + 1} / ${total}`}
        labelRight={config.mode === 'exam40' ? 'EXAMEN' : 'META'}
      />

      {/* Floating points popup */}
      {floatingPts && (
        <div
          key={floatingPts.key}
          className={`floating-pts pixel-font ${
            floatingPts.kind === 'ok'
              ? 'pts-ok'
              : floatingPts.kind === 'blank'
              ? 'pts-blank'
              : 'pts-miss'
          }`}
          aria-live="polite"
        >
          {floatingPts.text}
        </div>
      )}

      {/* Question Card */}
      <main className="question-card">
        <div className="question-meta-bar">
          <div className="tema-badge pixel-font">
            TEMA {String(q.tema).padStart(2, '0')}
          </div>
          <div className="tema-title-pill">{q.temaTitle}</div>
          {questionTimer !== null && (
            <div
              className={`timer-badge pixel-font ${
                questionTimer <= 5 ? 'timer-urgent' : ''
              }`}
            >
              ⏱ {questionTimer}s
            </div>
          )}
        </div>

        <h2 className="question-prompt">{q.prompt}</h2>

        {q.code && <CodeBlock code={q.code} lang={q.codeLang} />}

        {/* Options */}
        <div className="options-list">
          {OPTION_SLOTS.map((slot) => {
            const origKey = presented.optionMap[slot];
            const optText = q.options[origKey];
            const isCorrectSlot = slot === presented.correctSlot;
            const isSelected = slot === selectedSlot;

            let stateClass = '';
            let badgeText = '';
            if (answered) {
              if (isCorrectSlot) {
                stateClass = 'opt-correct';
                badgeText = '✓ CORRECTA';
              } else if (isSelected && !isCorrectSlot) {
                stateClass = 'opt-wrong';
                badgeText = '✗ TU RESPUESTA';
              } else {
                stateClass = 'opt-dim';
              }
            }

            return (
              <button
                key={slot}
                type="button"
                disabled={answered}
                className={`option-btn ${stateClass}`}
                onClick={() => handleSelect(slot)}
              >
                <span className="option-letter pixel-font">{slot.toUpperCase()}</span>
                <span className="option-text">{optText}</span>
                {answered && config.shuffleOptions && (
                  <span className="orig-key-chip display-font" title="Letra en el orden original del test">
                    orig. {origKey.toUpperCase()}
                  </span>
                )}
                {badgeText && (
                  <span className="option-badge pixel-font">{badgeText}</span>
                )}
              </button>
            );
          })}
        </div>

        {!answered && allowBlank && (
          <button
            type="button"
            className="btn-blank display-font"
            onClick={handleLeaveBlank}
          >
            ○ DEJAR EN BLANCO (NO RESTA) [S]
          </button>
        )}

        {!answered && (
          <div className="kbd-hint pixel-font">
            {allowBlank
              ? 'ATAJOS: [A] [B] [C] · [S] EN BLANCO'
              : 'ATAJOS: [A] [B] [C] o [1] [2] [3]'}
          </div>
        )}

        {/* Instant Justification Panel (matches Preguntas_Contestadas_Justificacion.md) */}
        {answered && (
          <div
            ref={justificationRef}
            className={`justification-box ${
              isBlankAnswer
                ? 'just-blank'
                : !timedOut && selectedSlot === presented.correctSlot
                ? 'just-ok'
                : 'just-bad'
            }`}
          >
            <div className="just-head">
              <span className="pixel-font just-status">
                {isBlankAnswer
                  ? '○ EN BLANCO (NO DESCUENTA NOTA)'
                  : !timedOut && selectedSlot === presented.correctSlot
                  ? '★ ¡RESPUESTA CORRECTA!'
                  : timedOut
                  ? '⏱ ¡TIEMPO AGOTADO!'
                  : config.errorPenalty > 0
                  ? `✗ INCORRECTA (-${config.errorPenalty} ACIERTO)`
                  : '✗ RESPUESTA INCORRECTA'}
              </span>
              <span className="just-answer-ref">
                Correcta: <strong>{presented.correctSlot.toUpperCase()})</strong>{' '}
                {q.options[q.correctOption]}
                {config.shuffleOptions && (
                  <span className="orig-inline-note">
                    {' '}(orig. {q.correctOption.toUpperCase()})
                  </span>
                )}
              </span>
            </div>

            {/* Exact PDF citations + verbatim quotes */}
            <div className="citations-wrap">
              {q.citations.map((cit, idx) => (
                <div key={idx} className="citation-card">
                  <div className="citation-source">
                    <span className="pdf-chip pixel-font">{formatCitationSource(cit.pdf)}</span>
                    <span className="page-chip pixel-font">
                      {formatPagesLabel(cit.pdf, cit.pages, cit.totalPages)}
                    </span>
                  </div>
                  <blockquote className="citation-quote">“{cit.exactQuote}”</blockquote>
                </div>
              ))}
            </div>

            {/* Extra explanation */}
            <div className="just-explanation">
              <div className="pixel-font expl-label">EXPLICACIÓN</div>
              <p>{q.explanation}</p>
            </div>

            {q.note && (
              <div className="just-note">
                <strong>Nota:</strong> {q.note}
              </div>
            )}

            <button
              type="button"
              className="btn-next-q pixel-font"
              onClick={handleNext}
            >
              {outOfLives
                ? 'VER RESULTADOS [ENTER] ▶'
                : isLast
                ? 'FINALIZAR PARTIDA [ENTER] ▶'
                : 'SIGUIENTE PREGUNTA [ENTER] ▶'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
