import type {
  GameMode,
  HighScoreEntry,
  PlayerData,
  SavedMaestroSession,
} from '../types';

const STORAGE_KEY = 'pcp_arcade_player_v1';

export function getDefaultPlayerData(): PlayerData {
  return {
    playerTag: 'JUGADOR',
    highScore: 0,
    totalCoins: 0,
    creditsPlayed: 0,
    soundEnabled: true,
    crtEnabled: true,
    themeStats: {},
    masteredIds: [],
    wrongQueueIds: [],
    examGrades: [],
    records: [],
    bestByMode: {},
    savedMaestro: null,
  };
}

export function loadPlayerData(): PlayerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPlayerData();
    const parsed = JSON.parse(raw) as Partial<PlayerData>;
    return {
      ...getDefaultPlayerData(),
      ...parsed,
      themeStats: parsed.themeStats ?? {},
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      wrongQueueIds: Array.isArray(parsed.wrongQueueIds) ? parsed.wrongQueueIds : [],
      examGrades: Array.isArray(parsed.examGrades) ? parsed.examGrades : [],
      records: Array.isArray(parsed.records) ? parsed.records : [],
      bestByMode: parsed.bestByMode ?? {},
      savedMaestro: parsed.savedMaestro
        ? {
            ...parsed.savedMaestro,
            blank: parsed.savedMaestro.blank ?? 0,
          }
        : null,
    };
  } catch {
    return getDefaultPlayerData();
  }
}

export function savePlayerData(data: PlayerData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetPlayerData(): PlayerData {
  const fresh = getDefaultPlayerData();
  savePlayerData(fresh);
  return fresh;
}

export function recordAnswerProgress(
  prev: PlayerData,
  questionId: string,
  tema: number,
  isCorrect: boolean,
  isBlank = false
): PlayerData {
  const current = prev.themeStats[tema] ?? { answered: 0, correct: 0 };
  const themeStats = {
    ...prev.themeStats,
    [tema]: {
      answered: current.answered + 1,
      correct: current.correct + (isCorrect ? 1 : 0),
    },
  };

  const masteredSet = new Set(prev.masteredIds);
  const wrongSet = new Set(prev.wrongQueueIds);
  if (isCorrect) {
    masteredSet.add(questionId);
    wrongSet.delete(questionId);
  } else if (isBlank) {
    wrongSet.add(questionId);
  } else {
    wrongSet.add(questionId);
  }

  return {
    ...prev,
    themeStats,
    masteredIds: Array.from(masteredSet),
    wrongQueueIds: Array.from(wrongSet),
    totalCoins: prev.totalCoins + (isCorrect ? 1 : 0),
  };
}

export function recordFinishedGame(
  prev: PlayerData,
  entry: Omit<HighScoreEntry, 'id' | 'dateIso'>
): { next: PlayerData; isNewGlobalHigh: boolean; isNewModeHigh: boolean } {
  const prevBestMode = prev.bestByMode[entry.mode] ?? 0;
  const isNewGlobalHigh = entry.score > prev.highScore;
  const isNewModeHigh = entry.score > prevBestMode;

  const fullEntry: HighScoreEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dateIso: new Date().toISOString(),
  };

  const records = [...prev.records, fullEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 25);

  const examGrades =
    entry.mode === 'exam40' && entry.grade10 !== null
      ? [...prev.examGrades, entry.grade10].slice(-30)
      : prev.examGrades;

  const next: PlayerData = {
    ...prev,
    highScore: Math.max(prev.highScore, entry.score),
    creditsPlayed: prev.creditsPlayed + 1,
    bestByMode: {
      ...prev.bestByMode,
      [entry.mode]: Math.max(prevBestMode, entry.score),
    },
    examGrades,
    records,
  };
  return { next, isNewGlobalHigh, isNewModeHigh };
}

export function updateSavedMaestro(
  prev: PlayerData,
  session: SavedMaestroSession | null
): PlayerData {
  return { ...prev, savedMaestro: session };
}

export function formatScore(value: number, digits = 10): string {
  const clamped = Math.max(0, Math.floor(value));
  return String(clamped).padStart(digits, '0');
}

export function modeLabel(mode: GameMode): string {
  switch (mode) {
    case 'exam40':
      return 'EXAMEN 40';
    case 'maestro':
      return 'TEST MAESTRO';
    case 'survival':
      return 'SUPERVIVENCIA';
    case 'topics':
      return 'POR TEMAS';
    case 'review':
      return 'REPASO FALLOS';
  }
}
