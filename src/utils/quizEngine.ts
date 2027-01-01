import type {
  GameConfig,
  OptionKey,
  PresentedQuestion,
  Question,
  SurvivalDifficulty,
} from '../types';

const OPTION_KEYS: OptionKey[] = ['a', 'b', 'c'];

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deduplicates questions that share a `duplicateGroup` (e.g., identical questions
 * appearing in both Tema 10 and Tema 11). Picks one representative randomly per group.
 */
export function deduplicateQuestions(questions: Question[], preferShuffle = true): Question[] {
  const groups = new Map<string, Question[]>();
  const singles: Question[] = [];

  for (const q of questions) {
    if (!q.duplicateGroup) {
      singles.push(q);
    } else {
      const list = groups.get(q.duplicateGroup) ?? [];
      list.push(q);
      groups.set(q.duplicateGroup, list);
    }
  }

  const picked = [...singles];
  groups.forEach((list) => {
    const idx = preferShuffle ? Math.floor(Math.random() * list.length) : 0;
    picked.push(list[idx]);
  });

  return picked;
}

/**
 * Generates an exam of exactly `total` (40) questions distributed across all 12 themes:
 * - Guarantees at least 1 question from every theme (so all 12 themes appear).
 * - Random realistic counts per theme (min 1, max 6 — e.g. 2 from one, 5 from another).
 * - Never includes two questions from the same duplicateGroup.
 * - Shuffles the final order of the 40 questions every single run.
 */
export function generateFinalExam40(allQuestions: Question[], total = 40): Question[] {
  const uniquePool = deduplicateQuestions(allQuestions, true);
  const byTema = new Map<number, Question[]>();
  for (let t = 1; t <= 12; t++) {
    byTema.set(t, shuffleArray(uniquePool.filter((q) => q.tema === t)));
  }

  const quotas = new Map<number, number>();
  const minPerTema = 1;
  const maxPerTema = 6;

  // Start with 1 from every theme
  let assigned = 0;
  for (let t = 1; t <= 12; t++) {
    const avail = byTema.get(t)?.length ?? 0;
    const take = Math.min(minPerTema, avail);
    quotas.set(t, take);
    assigned += take;
  }

  // Randomly distribute remaining slots (up to maxPerTema and pool availability)
  let guard = 0;
  while (assigned < total && guard < 2000) {
    guard++;
    const candidates: number[] = [];
    for (let t = 1; t <= 12; t++) {
      const current = quotas.get(t) ?? 0;
      const avail = byTema.get(t)?.length ?? 0;
      if (current < avail && current < maxPerTema) {
        // Weight slightly higher for themes with lower quota to keep spread organic (2..5 typical)
        candidates.push(t);
      }
    }
    if (candidates.length === 0) {
      // Relax maxPerTema if needed
      for (let t = 1; t <= 12; t++) {
        const current = quotas.get(t) ?? 0;
        const avail = byTema.get(t)?.length ?? 0;
        if (current < avail) candidates.push(t);
      }
    }
    if (candidates.length === 0) break;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    quotas.set(chosen, (quotas.get(chosen) ?? 0) + 1);
    assigned++;
  }

  const selected: Question[] = [];
  for (let t = 1; t <= 12; t++) {
    const count = quotas.get(t) ?? 0;
    const pool = byTema.get(t) ?? [];
    selected.push(...pool.slice(0, count));
  }

  return shuffleArray(selected);
}

export function buildQuestionDeck(
  allQuestions: Question[],
  config: GameConfig,
  wrongQueueIds: string[]
): Question[] {
  switch (config.mode) {
    case 'exam40':
      return generateFinalExam40(allQuestions, 40);

    case 'maestro': {
      const base = config.maestroIncludeDuplicates
        ? [...allQuestions]
        : deduplicateQuestions(allQuestions, true);
      if (config.maestroShuffle) {
        return shuffleArray(base);
      }
      return [...base].sort((a, b) => a.tema - b.tema || a.number - b.number);
    }

    case 'survival': {
      return shuffleArray(deduplicateQuestions(allQuestions, true));
    }

    case 'topics': {
      const chosen = new Set(config.selectedTemas.length > 0 ? config.selectedTemas : [1]);
      const filtered = allQuestions.filter((q) => chosen.has(q.tema));
      // Deduplicate only when multiple themes are selected together
      const pool = chosen.size > 1 ? deduplicateQuestions(filtered, true) : filtered;
      return shuffleArray(pool);
    }

    case 'review': {
      const wrongSet = new Set(wrongQueueIds);
      const pool = allQuestions.filter((q) => wrongSet.has(q.id));
      return shuffleArray(pool);
    }
  }
}

export function presentQuestion(
  question: Question,
  shuffleOptions: boolean
): PresentedQuestion {
  const order = shuffleOptions ? shuffleArray(OPTION_KEYS) : [...OPTION_KEYS];
  const optionMap: Record<OptionKey, OptionKey> = {
    a: order[0],
    b: order[1],
    c: order[2],
  };
  const correctSlot = OPTION_KEYS.find(
    (slot) => optionMap[slot] === question.correctOption
  ) as OptionKey;

  return {
    question,
    optionMap,
    correctSlot,
  };
}

export function getComboMultiplier(streak: number): number {
  if (streak >= 15) return 5;
  if (streak >= 10) return 4;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

export function getInitialLives(
  mode: GameConfig['mode'],
  examWithLives: boolean,
  difficulty: SurvivalDifficulty
): number | null {
  if (mode === 'exam40') {
    return examWithLives ? 3 : null;
  }
  if (mode === 'survival') {
    if (difficulty === 'normal') return 5;
    if (difficulty === 'hard') return 3;
    return 1;
  }
  return null;
}

export function getQuestionTimerSeconds(
  mode: GameConfig['mode'],
  difficulty: SurvivalDifficulty
): number | null {
  if (mode === 'survival' && difficulty === 'demon') return 25;
  return null;
}

export function calculatePoints(
  isCorrect: boolean,
  newStreak: number,
  remainingSec: number | null,
  timerTotalSec: number | null
): number {
  if (!isCorrect) return 0;
  const base = 100;
  const mult = getComboMultiplier(newStreak);
  let speedBonus = 0;
  if (remainingSec !== null && timerTotalSec !== null && timerTotalSec > 0) {
    speedBonus = Math.round((remainingSec / timerTotalSec) * 50);
  }
  return base * mult + speedBonus;
}

/** Calculates exam grade over 10 applying wrong-answer penalty (blanks do not deduct). */
export function calculateExamGrade10(
  correct: number,
  wrong: number,
  total: number,
  errorPenalty: number
): number {
  if (total <= 0) return 0;
  return Math.max(0, ((correct - wrong * errorPenalty) / total) * 10);
}

/** Returns max duration in seconds (3600s = 1h) for timed Final Exam mode, or null. */
export function getExamDurationSeconds(config: GameConfig): number | null {
  if (config.mode === 'exam40' && config.examTimed60m) return 3600;
  return null;
}

/** Formats PDF source filename into a clean label (e.g. "t_t09.pdf" -> "Tema 9"). */
export function formatCitationSource(pdf: string): string {
  const m = pdf.match(/^(t|ec|ea|er)_t(\d+).*\.pdf$/i);
  if (!m) return pdf.replace(/\.pdf$/i, '');
  const kind = m[1].toLowerCase();
  const num = parseInt(m[2], 10);
  if (kind === 't') return `Tema ${num}`;
  if (kind === 'ec') return `Tema ${num} · Casa`;
  if (kind === 'ea') return `Tema ${num} · Aula`;
  return `Tema ${num} · Repaso`;
}
