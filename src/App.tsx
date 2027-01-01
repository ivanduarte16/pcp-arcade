import { useEffect, useMemo, useState } from 'react';
import rawDataset from './data/questions.json';
import type {
  AnswerRecord,
  GameConfig,
  PlayerData,
  Question,
  QuestionsDataset,
  Screen,
} from './types';
import { buildQuestionDeck, calculateExamGrade10 } from './utils/quizEngine';
import {
  playClick,
  playCoinStart,
  playGameOver,
  playSelectMode,
  playStageClear,
  setSoundEnabled,
} from './utils/sound';
import {
  loadPlayerData,
  recordAnswerProgress,
  recordFinishedGame,
  resetPlayerData,
  savePlayerData,
  updateSavedMaestro,
} from './utils/storage';
import { TitleScreen } from './components/TitleScreen';
import { MainMenu } from './components/MainMenu';
import { GameScreen } from './components/GameScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { StudyBankScreen } from './components/StudyBankScreen';
import { LeaderboardModal } from './components/LeaderboardModal';

const dataset = rawDataset as unknown as QuestionsDataset;

interface RunSummary {
  config: GameConfig;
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
  isNewGlobalHigh: boolean;
  isNewModeHigh: boolean;
}

export function App() {
  const [player, setPlayer] = useState<PlayerData>(() => loadPlayerData());
  const [screen, setScreen] = useState<Screen>('title');
  const [activeConfig, setActiveConfig] = useState<GameConfig | null>(null);
  const [activeDeck, setActiveDeck] = useState<Question[]>([]);
  const [runKey, setRunKey] = useState(0);
  const [resumeState, setResumeState] = useState<{
    currentIndex: number;
    score: number;
    correct: number;
    wrong: number;
    blank: number;
    streak: number;
    maxStreak: number;
    answers: AnswerRecord[];
    elapsedSec: number;
  } | null>(null);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const questionsById = useMemo(
    () => new Map(dataset.questions.map((q) => [q.id, q])),
    []
  );

  // Sync audio toggle & persist player data
  useEffect(() => {
    setSoundEnabled(player.soundEnabled);
    savePlayerData(player);
  }, [player]);

  // Apply CRT class on body
  useEffect(() => {
    document.body.classList.toggle('crt-on', player.crtEnabled);
  }, [player.crtEnabled]);

  const toggleSound = () => {
    setPlayer((prev) => {
      const next = !prev.soundEnabled;
      setSoundEnabled(next);
      return { ...prev, soundEnabled: next };
    });
  };

  const toggleCrt = () => {
    playClick();
    setPlayer((prev) => ({ ...prev, crtEnabled: !prev.crtEnabled }));
  };

  const handleEnterMenu = () => {
    playCoinStart();
    setScreen('menu');
  };

  const handleStartGame = (config: GameConfig) => {
    playSelectMode();
    if (config.mode === 'maestro' && config.resumeSavedMaestro && player.savedMaestro) {
      const saved = player.savedMaestro;
      const restoredDeck = saved.questionIds
        .map((id) => questionsById.get(id))
        .filter((q): q is Question => Boolean(q));
      if (restoredDeck.length > 0 && saved.currentIndex < restoredDeck.length) {
        setActiveConfig({
          ...config,
          shuffleOptions: saved.shuffleOptions,
          maestroIncludeDuplicates: saved.includeDuplicates,
        });
        setActiveDeck(restoredDeck);
        setResumeState({
          currentIndex: saved.currentIndex,
          score: saved.score,
          correct: saved.correct,
          wrong: saved.wrong,
          blank: saved.blank ?? 0,
          streak: saved.streak,
          maxStreak: saved.maxStreak,
          answers: saved.answers,
          elapsedSec: saved.elapsedSec,
        });
        setRunKey((k) => k + 1);
        setScreen('game');
        return;
      }
    }

    const deck = buildQuestionDeck(dataset.questions, config, player.wrongQueueIds);
    if (deck.length === 0) {
      return;
    }
    setActiveConfig(config);
    setActiveDeck(deck);
    setResumeState(null);
    setRunKey((k) => k + 1);
    setScreen('game');
  };

  const handleAnswerRecorded = (
    questionId: string,
    tema: number,
    isCorrect: boolean,
    isBlank = false
  ) => {
    setPlayer((prev) => recordAnswerProgress(prev, questionId, tema, isCorrect, isBlank));
  };

  const handleMaestroCheckpoint = (state: {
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
  }) => {
    if (!activeConfig) return;
    setPlayer((prev) =>
      updateSavedMaestro(prev, {
        ...state,
        shuffleOptions: activeConfig.shuffleOptions,
        includeDuplicates: activeConfig.maestroIncludeDuplicates,
        savedAt: new Date().toISOString(),
      })
    );
  };

  const handleFinish = (summary: {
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
  }) => {
    if (!activeConfig) return;
    const accuracy = summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
    const penalty = activeConfig.mode === 'exam40' ? activeConfig.errorPenalty : 0;
    const grade10 =
      activeConfig.mode === 'survival'
        ? null
        : calculateExamGrade10(summary.correct, summary.wrong, summary.total, penalty);

    if (summary.gameOver) {
      playGameOver();
    } else {
      playStageClear();
    }

    let isNewGlobalHigh = false;
    let isNewModeHigh = false;

    setPlayer((prev) => {
      const { next, isNewGlobalHigh: g, isNewModeHigh: m } = recordFinishedGame(prev, {
        player: prev.playerTag,
        mode: activeConfig.mode,
        difficulty: activeConfig.mode === 'survival' ? activeConfig.survivalDifficulty : undefined,
        score: summary.score,
        correct: summary.correct,
        blank: summary.blank,
        errorPenalty: penalty,
        total: summary.total,
        accuracy,
        maxStreak: summary.maxStreak,
        grade10,
      });
      isNewGlobalHigh = g;
      isNewModeHigh = m;
      return activeConfig.mode === 'maestro' ? updateSavedMaestro(next, null) : next;
    });

    setLastSummary({
      config: activeConfig,
      ...summary,
      isNewGlobalHigh,
      isNewModeHigh,
    });
    setScreen('results');
  };

  return (
    <div className="arcade-shell">
      {/* Synthwave Retro Background */}
      <div className="bg-stars" aria-hidden="true" />
      <div className="bg-horizon-glow" aria-hidden="true" />
      <div className="bg-grid-floor" aria-hidden="true" />
      <div className="crt-overlay" aria-hidden="true" />

      <div className="arcade-content">
        {screen === 'title' && (
          <TitleScreen
            highScore={player.highScore}
            creditsPlayed={player.creditsPlayed}
            soundEnabled={player.soundEnabled}
            crtEnabled={player.crtEnabled}
            onStart={handleEnterMenu}
            onToggleSound={toggleSound}
            onToggleCrt={toggleCrt}
          />
        )}

        {screen === 'menu' && (
          <MainMenu
            player={player}
            themes={dataset.themes}
            totalQuestions={dataset.meta.totalQuestions}
            uniqueQuestions={dataset.meta.uniqueQuestions}
            onUpdatePlayerTag={(tag) => setPlayer((p) => ({ ...p, playerTag: tag }))}
            onStartGame={handleStartGame}
            onOpenStudy={() => {
              playClick();
              setScreen('study');
              window.scrollTo({ top: 0 });
            }}
            onOpenLeaderboard={() => {
              playClick();
              setShowLeaderboard(true);
            }}
            onBackToTitle={() => {
              playClick();
              setScreen('title');
            }}
            onToggleSound={toggleSound}
            onToggleCrt={toggleCrt}
          />
        )}

        {screen === 'game' && activeConfig && activeDeck.length > 0 && (
          <GameScreen
            key={runKey}
            config={activeConfig}
            deck={activeDeck}
            highScore={player.highScore}
            soundEnabled={player.soundEnabled}
            initialState={resumeState ?? undefined}
            onAnswerRecorded={handleAnswerRecorded}
            onMaestroCheckpoint={handleMaestroCheckpoint}
            onFinish={handleFinish}
            onQuitToMenu={() => {
              playClick();
              setScreen('menu');
            }}
            onToggleSound={toggleSound}
          />
        )}

        {screen === 'study' && (
          <StudyBankScreen
            questions={dataset.questions}
            themes={dataset.themes}
            wrongQueueIds={player.wrongQueueIds}
            onBackToMenu={() => {
              playClick();
              setScreen('menu');
              window.scrollTo({ top: 0 });
            }}
          />
        )}

        {screen === 'results' && lastSummary && (
          <ResultsScreen
            mode={lastSummary.config.mode}
            playerTag={player.playerTag}
            score={lastSummary.score}
            correct={lastSummary.correct}
            wrong={lastSummary.wrong}
            blank={lastSummary.blank}
            errorPenalty={lastSummary.config.mode === 'exam40' ? lastSummary.config.errorPenalty : 0}
            total={lastSummary.total}
            maxStreak={lastSummary.maxStreak}
            elapsedSec={lastSummary.elapsedSec}
            answers={lastSummary.answers}
            questionsUsed={lastSummary.questionsUsed}
            gameOver={lastSummary.gameOver}
            timeExpired={lastSummary.timeExpired}
            isNewGlobalHigh={lastSummary.isNewGlobalHigh}
            isNewModeHigh={lastSummary.isNewModeHigh}
            onPlayAgain={() => handleStartGame({ ...lastSummary.config, resumeSavedMaestro: false })}
            onReviewMistakes={() => {
              const failedIds = lastSummary.answers.filter((a) => !a.isCorrect).map((a) => a.questionId);
              const failedDeck = failedIds
                .map((id) => questionsById.get(id))
                .filter((q): q is Question => Boolean(q));
              if (failedDeck.length > 0) {
                playSelectMode();
                setActiveConfig({ ...lastSummary.config, mode: 'review', resumeSavedMaestro: false });
                setActiveDeck(failedDeck);
                setResumeState(null);
                setRunKey((k) => k + 1);
                setScreen('game');
              }
            }}
            onBackToMenu={() => {
              playClick();
              setScreen('menu');
            }}
          />
        )}
      </div>

      {showLeaderboard && (
        <LeaderboardModal
          player={player}
          themes={dataset.themes}
          onClose={() => {
            playClick();
            setShowLeaderboard(false);
          }}
          onResetData={() => {
            playClick();
            setPlayer(resetPlayerData());
          }}
        />
      )}
    </div>
  );
}
