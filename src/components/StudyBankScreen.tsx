import { useEffect, useMemo, useState } from 'react';
import type { OptionKey, Question, ThemeMeta } from '../types';
import { deduplicateQuestions, formatCitationSource } from '../utils/quizEngine';
import { CodeBlock } from './CodeBlock';

const OPTION_KEYS: OptionKey[] = ['a', 'b', 'c'];

interface StudyBankScreenProps {
  questions: Question[];
  themes: ThemeMeta[];
  wrongQueueIds: string[];
  onBackToMenu: () => void;
}

function formatPagesLabel(pdf: string, pages: number[], totalPages: number | null): string {
  const isTheory = pdf.startsWith('t_t');
  if (pages.length === 1) {
    return isTheory && totalPages ? `Pág. ${pages[0]}/${totalPages}` : `Pág. ${pages[0]}`;
  }
  return isTheory && totalPages
    ? `Págs. ${pages.join(', ')} (de ${totalPages})`
    : `Págs. ${pages.join(', ')}`;
}

export function StudyBankScreen({
  questions,
  themes,
  wrongQueueIds,
  onBackToMenu,
}: StudyBankScreenProps) {
  const [selectedTema, setSelectedTema] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [includeDuplicates, setIncludeDuplicates] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const wrongSet = useMemo(() => new Set(wrongQueueIds), [wrongQueueIds]);
  const totalUnique = useMemo(() => deduplicateQuestions(questions, false).length, [questions]);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const basePool = useMemo(() => {
    if (selectedTema !== 'all') {
      return questions
        .filter((q) => q.tema === selectedTema)
        .sort((a, b) => a.number - b.number);
    }
    const pool = includeDuplicates ? [...questions] : deduplicateQuestions(questions, false);
    return pool.sort((a, b) => a.tema - b.tema || a.number - b.number);
  }, [questions, selectedTema, includeDuplicates]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return basePool.filter((q) => {
      if (onlyWrong && !wrongSet.has(q.id)) return false;
      if (!query) return true;
      const haystacks = [
        q.prompt,
        q.code ?? '',
        q.options.a,
        q.options.b,
        q.options.c,
        q.explanation,
        q.temaTitle,
        ...q.citations.map((c) => c.exactQuote),
      ];
      return haystacks.some((h) => h.toLowerCase().includes(query));
    });
  }, [basePool, search, onlyWrong, wrongSet]);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleFlashcard = () => {
    setFlashcardMode((prev) => {
      if (!prev) {
        setRevealedIds(new Set());
      }
      return !prev;
    });
  };

  return (
    <div className="screen study-screen">
      {/* Header */}
      <header className="top-bar study-header">
        <button type="button" className="btn-mini pixel-font" onClick={onBackToMenu}>
          ◄ MENÚ
        </button>
        <h1 className="pixel-font study-title">BANCO DE ESTUDIO</h1>
        <div className="display-font study-counter">
          MOSTRANDO <span className="txt-grn">{filtered.length}</span> / {basePool.length}
        </div>
      </header>

      {/* Controls & Filters */}
      <section className="study-controls">
        <div className="study-search-row">
          <input
            type="search"
            className="study-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar en enunciado, código, opciones, citas o explicación (ej. MPI_Bcast, volatile)..."
            aria-label="Buscar preguntas"
          />
          {search && (
            <button
              type="button"
              className="btn-mini pixel-font"
              onClick={() => setSearch('')}
            >
              ✕
            </button>
          )}
        </div>

        <div className="study-toggles-row">
          <button
            type="button"
            className={`pill-opt display-font ${!flashcardMode ? 'is-active-grn' : ''}`}
            onClick={() => setFlashcardMode(false)}
          >
            ✓ VER RESPUESTAS
          </button>
          <button
            type="button"
            className={`pill-opt display-font ${flashcardMode ? 'is-active-cyan' : ''}`}
            onClick={handleToggleFlashcard}
          >
            👁 MODO FLASHCARD
          </button>
          <button
            type="button"
            className={`pill-opt display-font ${onlyWrong ? 'is-active-mag' : ''}`}
            disabled={wrongQueueIds.length === 0}
            onClick={() => setOnlyWrong((v) => !v)}
          >
            ↺ SOLO FALLOS ({wrongQueueIds.length})
          </button>
          {selectedTema === 'all' && (
            <button
              type="button"
              className={`pill-opt display-font ${includeDuplicates ? 'is-active-org' : ''}`}
              onClick={() => setIncludeDuplicates((v) => !v)}
              title="Incluir o excluir las 9 preguntas repetidas entre Tema 10 y Tema 11"
            >
              {includeDuplicates ? `TODAS (${questions.length})` : `ÚNICAS (${totalUnique})`}
            </button>
          )}
        </div>

        <div className="study-theme-pills" role="tablist" aria-label="Filtrar por tema">
          <button
            type="button"
            className={`theme-filter-pill display-font ${selectedTema === 'all' ? 'is-active' : ''}`}
            onClick={() => setSelectedTema('all')}
          >
            TODOS
          </button>
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-filter-pill display-font ${selectedTema === t.id ? 'is-active' : ''}`}
              onClick={() => setSelectedTema(t.id)}
              title={t.title}
            >
              T{t.id} <span className="pill-sub">{t.count}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Questions List */}
      {filtered.length === 0 ? (
        <div className="empty-box study-empty">
          No hay preguntas que coincidan con el filtro actual.
        </div>
      ) : (
        <main className="study-list">
          {filtered.map((q) => {
            const isRevealed = !flashcardMode || revealedIds.has(q.id);
            return (
              <article key={q.id} className="study-card">
                <div className="question-meta-bar">
                  <div className="tema-badge pixel-font">
                    TEMA {String(q.tema).padStart(2, '0')}
                  </div>
                  <div className="tema-title-pill">{q.temaTitle}</div>
                </div>

                <h2 className="study-prompt">{q.prompt}</h2>

                {q.code && <CodeBlock code={q.code} lang={q.codeLang} />}

                <div className="study-options">
                  {OPTION_KEYS.map((key) => {
                    const isCorrect = key === q.correctOption;
                    return (
                      <div
                        key={key}
                        className={`study-opt ${isRevealed && isCorrect ? 'is-correct' : ''}`}
                      >
                        <span className="study-opt-letter pixel-font">{key.toUpperCase()}</span>
                        <span className="study-opt-text">{q.options[key]}</span>
                        {isRevealed && isCorrect && (
                          <span className="study-opt-badge pixel-font">✓ CORRECTA</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {flashcardMode && (
                  <button
                    type="button"
                    className="btn-reveal display-font"
                    onClick={() => toggleReveal(q.id)}
                  >
                    {isRevealed ? '▲ OCULTAR RESPUESTA Y JUSTIFICACIÓN' : '👁 VER RESPUESTA Y JUSTIFICACIÓN'}
                  </button>
                )}

                {isRevealed && (
                  <div className="study-justification">
                    <div className="citations-wrap">
                      {q.citations.map((cit, idx) => (
                        <div key={idx} className="citation-card compact">
                          <div className="citation-source">
                            <span className="pdf-chip pixel-font">
                              {formatCitationSource(cit.pdf)}
                            </span>
                            <span className="page-chip pixel-font">
                              {formatPagesLabel(cit.pdf, cit.pages, cit.totalPages)}
                            </span>
                          </div>
                          <blockquote className="citation-quote">“{cit.exactQuote}”</blockquote>
                        </div>
                      ))}
                    </div>

                    <div className="just-explanation">
                      <div className="pixel-font expl-label">EXPLICACIÓN</div>
                      <p>{q.explanation}</p>
                    </div>

                    {q.note && (
                      <div className="just-note">
                        <strong>Nota:</strong> {q.note}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </main>
      )}

      {showTopBtn && (
        <button
          type="button"
          className="btn-scroll-top pixel-font"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
        >
          ▲ ARRIBA
        </button>
      )}
    </div>
  );
}
