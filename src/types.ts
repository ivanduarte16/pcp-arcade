export type OptionKey = 'a' | 'b' | 'c';

export interface Citation {
  pdf: string;
  pages: number[];
  totalPages: number | null;
  exactQuote: string;
}

export interface Question {
  id: string;
  tema: number;
  temaTitle: string;
  number: number;
  prompt: string;
  code: string | null;
  codeLang: 'java' | 'c' | null;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  citations: Citation[];
  explanation: string;
  note: string | null;
  duplicateGroup: string | null;
}

export interface ThemeMeta {
  id: number;
  title: string;
  count: number;
  pdf: string;
}

export interface QuestionsDataset {
  meta: {
    subject: string;
    university: string;
    course: string;
    totalQuestions: number;
    uniqueQuestions: number;
    duplicateGroups: number;
  };
  themes: ThemeMeta[];
  questions: Question[];
}

export type GameMode = 'exam40' | 'maestro' | 'survival' | 'topics' | 'review';
export type SurvivalDifficulty = 'normal' | 'hard' | 'demon';
export type Screen = 'title' | 'menu' | 'game' | 'results' | 'study';

export interface PresentedQuestion {
  question: Question;
  /** Mapping from displayed slot ('a' | 'b' | 'c') to original option key */
  optionMap: Record<OptionKey, OptionKey>;
  /** The displayed slot key that holds the correct answer */
  correctSlot: OptionKey;
}

export interface AnswerRecord {
  questionId: string;
  tema: number;
  selectedSlot: OptionKey | null; // null if timed out or left blank
  correctSlot: OptionKey;
  isCorrect: boolean;
  isBlank: boolean;
  pointsEarned: number;
  timeTakenMs: number;
}

export interface GameConfig {
  mode: GameMode;
  shuffleOptions: boolean;
  examWithLives: boolean;
  examTimed60m: boolean;
  errorPenalty: number; // 0.5 | 0.33 | 0
  maestroIncludeDuplicates: boolean;
  maestroShuffle: boolean;
  survivalDifficulty: SurvivalDifficulty;
  selectedTemas: number[];
  resumeSavedMaestro?: boolean;
}

export interface HighScoreEntry {
  id: string;
  player: string;
  mode: GameMode;
  difficulty?: SurvivalDifficulty;
  score: number;
  correct: number;
  blank?: number;
  errorPenalty?: number;
  total: number;
  accuracy: number;
  maxStreak: number;
  grade10: number | null;
  dateIso: string;
}

export interface ThemeStats {
  answered: number;
  correct: number;
}

export interface SavedMaestroSession {
  questionIds: string[];
  currentIndex: number;
  score: number;
  correct: number;
  wrong: number;
  blank: number;
  streak: number;
  maxStreak: number;
  shuffleOptions: boolean;
  includeDuplicates: boolean;
  answers: AnswerRecord[];
  elapsedSec: number;
  savedAt: string;
}

export interface PlayerData {
  playerTag: string;
  highScore: number;
  totalCoins: number;
  creditsPlayed: number;
  soundEnabled: boolean;
  crtEnabled: boolean;
  themeStats: Record<number, ThemeStats>;
  masteredIds: string[];
  wrongQueueIds: string[];
  examGrades: number[];
  records: HighScoreEntry[];
  bestByMode: Partial<Record<GameMode, number>>;
  savedMaestro: SavedMaestroSession | null;
}
