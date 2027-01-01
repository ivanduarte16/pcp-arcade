import { useState } from 'react';
import type {
  GameConfig,
  GameMode,
  PlayerData,
  SurvivalDifficulty,
  ThemeMeta,
} from '../types';
import { formatScore } from '../utils/storage';
import { BoltIcon, CoinIcon, DashCubeIcon, HeartIcon, SkullIcon, StarIcon, TrophyIcon } from './PixelIcons';

interface MainMenuProps {
  player: PlayerData;
  themes: ThemeMeta[];
  totalQuestions: number;
  uniqueQuestions: number;
  onUpdatePlayerTag: (tag: string) => void;
  onStartGame: (config: GameConfig) => void;
  onOpenStudy: () => void;
  onOpenLeaderboard: () => void;
  onBackToTitle: () => void;
  onToggleSound: () => void;
  onToggleCrt: () => void;
}

export function MainMenu({
  player,
  themes,
  totalQuestions,
  uniqueQuestions,
  onUpdatePlayerTag,
  onStartGame,
  onOpenStudy,
  onOpenLeaderboard,
  onBackToTitle,
  onToggleSound,
  onToggleCrt,
}: MainMenuProps) {
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [examWithLives, setExamWithLives] = useState(false);
  const [examTimed60m, setExamTimed60m] = useState(true);
  const [errorPenalty, setErrorPenalty] = useState<number>(0.5);
  const [maestroIncludeDuplicates, setMaestroIncludeDuplicates] = useState(false);
  const [maestroShuffle, setMaestroShuffle] = useState(true);
  const [survivalDifficulty, setSurvivalDifficulty] = useState<SurvivalDifficulty>('hard');
  const [selectedTemas, setSelectedTemas] = useState<number[]>([1]);
  const [showTopicsPicker, setShowTopicsPicker] = useState(false);
  const [editingTag, setEditingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState(player.playerTag);

  const masteredCount = player.masteredIds.length;
  const wrongCount = player.wrongQueueIds.length;
  const avgGrade =
    player.examGrades.length > 0
      ? (player.examGrades.reduce((a, b) => a + b, 0) / player.examGrades.length).toFixed(2)
      : '—';

  const commitTag = () => {
    const clean = tagDraft.trim().toUpperCase().slice(0, 14) || 'JUGADOR';
    onUpdatePlayerTag(clean);
    setTagDraft(clean);
    setEditingTag(false);
  };

  const toggleTema = (id: number) => {
    setSelectedTemas((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id].sort((a, b) => a - b)
    );
  };

  const launch = (mode: GameMode, resumeSavedMaestro = false) => {
    onStartGame({
      mode,
      shuffleOptions,
      examWithLives,
      examTimed60m,
      errorPenalty: mode === 'exam40' ? errorPenalty : 0,
      maestroIncludeDuplicates,
      maestroShuffle,
      survivalDifficulty,
      selectedTemas,
      resumeSavedMaestro,
    });
  };

  const bestFor = (mode: GameMode) => formatScore(player.bestByMode[mode] ?? 0, 6);

  return (
    <div className="screen menu-screen">
      {/* Top Bar */}
      <header className="top-bar">
        <button type="button" className="btn-mini pixel-font" onClick={onBackToTitle}>
          ◄ TÍTULO
        </button>

        <div className="top-bar-player">
          <CoinIcon size={18} />
          {editingTag ? (
            <form
              className="tag-form"
              onSubmit={(e) => {
                e.preventDefault();
                commitTag();
              }}
            >
              <input
                type="text"
                className="tag-input pixel-font"
                value={tagDraft}
                maxLength={14}
                autoFocus
                onChange={(e) => setTagDraft(e.target.value)}
                onBlur={commitTag}
                aria-label="Nombre de jugador"
              />
            </form>
          ) : (
            <button
              type="button"
              className="tag-btn pixel-font"
              onClick={() => {
                setTagDraft(player.playerTag);
                setEditingTag(true);
              }}
              title="Pulsa para editar tu nombre"
            >
              1P: {player.playerTag} ✎
            </button>
          )}
        </div>

        <div className="top-bar-actions">
          <button type="button" className="btn-mini pixel-font" onClick={onOpenStudy}>
            📖 ESTUDIO
          </button>
          <button type="button" className="btn-mini pixel-font" onClick={onOpenLeaderboard}>
            <TrophyIcon size={14} /> RÉCORDS
          </button>
          <button type="button" className="btn-mini pixel-font" onClick={onToggleSound}>
            {player.soundEnabled ? 'SFX ON' : 'SFX OFF'}
          </button>
          <button type="button" className="btn-mini pixel-font" onClick={onToggleCrt}>
            {player.crtEnabled ? 'CRT ON' : 'CRT OFF'}
          </button>
        </div>
      </header>

      {/* Player Stats Strip */}
      <section className="stats-strip">
        <div className="stat-box border-org">
          <div className="pixel-font stat-k">HIGH SCORE</div>
          <div className="pixel-font stat-v txt-org">{formatScore(player.highScore, 8)}</div>
        </div>
        <div className="stat-box border-grn">
          <div className="pixel-font stat-k">DOMINADAS</div>
          <div className="pixel-font stat-v txt-grn">
            {masteredCount}/{totalQuestions}
          </div>
        </div>
        <div className="stat-box border-mag">
          <div className="pixel-font stat-k">MEDIA EXAMEN</div>
          <div className="pixel-font stat-v txt-mag">{avgGrade === '—' ? '—' : `${avgGrade}/10`}</div>
        </div>
        <div className="stat-box border-cyan">
          <div className="pixel-font stat-k">MONEDAS</div>
          <div className="pixel-font stat-v txt-cyan">
            <CoinIcon size={14} /> {player.totalCoins}
          </div>
        </div>
      </section>

      {/* Menu Heading + Global Option */}
      <div className="menu-header-row">
        <div>
          <h1 className="pixel-font menu-title">SELECT STAGE</h1>
          <p className="menu-subtitle">Elige un modo de partida. Cada acierto suma combo y cada fallo muestra la cita exacta del PDF.</p>
        </div>
        <label className="arcade-switch">
          <input
            type="checkbox"
            checked={shuffleOptions}
            onChange={(e) => setShuffleOptions(e.target.checked)}
          />
          <span className="switch-box" />
          <span className="pixel-font switch-label">BARAJAR A/B/C</span>
        </label>
      </div>

      {/* Mode Cards Grid */}
      <section className="modes-grid">
        {/* 1. EXAMEN FINAL 40 PREGUNTAS (Featured) */}
        <article className="mode-card mode-featured">
          <div className="mode-ribbon pixel-font">★ PRINCIPAL · EXAMEN REAL</div>
          <div className="mode-card-top">
            <DashCubeIcon size={38} color="#39FF14" accent="#FF7A00" />
            <div className="mode-meta">
              <div className="display-font mode-diff txt-grn">40 PREGUNTAS · 12 TEMAS</div>
              <h2 className="pixel-font mode-name">EXAMEN FINAL</h2>
            </div>
            <div className="mode-best pixel-font">
              <span>BEST</span>
              <strong>{bestFor('exam40')}</strong>
            </div>
          </div>
          <p className="mode-desc">
            Simula el examen real: <strong>40 preguntas aleatorias entre los 12 temas</strong> (mín. 1 y máx. 6 por tema), <strong>duración máxima de 1 hora (60 min)</strong>, <strong>los errores descuentan nota</strong> y puedes dejar preguntas <strong>en blanco sin penalización</strong>.
          </p>
          <div className="mode-options-row">
            <button
              type="button"
              className={`pill-opt pixel-font ${examTimed60m ? 'is-active-cyan' : ''}`}
              onClick={() => setExamTimed60m(true)}
            >
              ⏱ 60 MIN
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${!examTimed60m ? 'is-active-cyan' : ''}`}
              onClick={() => setExamTimed60m(false)}
            >
              SIN RELOJ
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${!examWithLives ? 'is-active-grn' : ''}`}
              onClick={() => setExamWithLives(false)}
            >
              ESTÁNDAR (40)
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${examWithLives ? 'is-active-mag' : ''}`}
              onClick={() => setExamWithLives(true)}
            >
              3 VIDAS ♥
            </button>
          </div>
          <div className="mode-options-row">
            <button
              type="button"
              className={`pill-opt pixel-font ${errorPenalty === 0.5 ? 'is-active-org' : ''}`}
              onClick={() => setErrorPenalty(0.5)}
              title="Estándar universitario para 3 opciones: 2 fallos restan 1 acierto"
            >
              -0.5 / FALLO
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${errorPenalty === 0.33 ? 'is-active-org' : ''}`}
              onClick={() => setErrorPenalty(0.33)}
            >
              -0.33 / FALLO
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${errorPenalty === 0 ? 'is-active-grn' : ''}`}
              onClick={() => setErrorPenalty(0)}
            >
              SIN PENALIZ.
            </button>
          </div>
          <button
            type="button"
            className="btn-play btn-play-grn pixel-font"
            onClick={() => launch('exam40')}
          >
            ► NUEVO EXAMEN DE 40
          </button>
        </article>

        {/* 2. MODO MAESTRO (TODAS LAS PREGUNTAS) */}
        <article className="mode-card mode-orange">
          <div className="mode-card-top">
            <TrophyIcon size={36} />
            <div className="mode-meta">
              <div className="display-font mode-diff txt-org">
                {maestroIncludeDuplicates ? totalQuestions : uniqueQuestions} PREGUNTAS
              </div>
              <h2 className="pixel-font mode-name">TEST MAESTRO</h2>
            </div>
            <div className="mode-best pixel-font">
              <span>BEST</span>
              <strong>{bestFor('maestro')}</strong>
            </div>
          </div>
          <p className="mode-desc">
            La maratón completa con <strong>todas las preguntas del maestro</strong>. Se autoguarda en tu navegador para poder retomarla cuando quieras.
          </p>
          <div className="mode-options-row">
            <button
              type="button"
              className={`pill-opt pixel-font ${maestroShuffle ? 'is-active-org' : ''}`}
              onClick={() => setMaestroShuffle(true)}
            >
              BARAJADAS
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${!maestroShuffle ? 'is-active-org' : ''}`}
              onClick={() => setMaestroShuffle(false)}
            >
              POR TEMA
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${maestroIncludeDuplicates ? 'is-active-mag' : ''}`}
              onClick={() => setMaestroIncludeDuplicates((v) => !v)}
              title="Incluir o excluir preguntas repetidas entre T10 y T11"
            >
              {maestroIncludeDuplicates ? `TODAS (${totalQuestions})` : `ÚNICAS (${uniqueQuestions})`}
            </button>
          </div>
          <div className="mode-cta-row">
            <button
              type="button"
              className="btn-play btn-play-org pixel-font"
              onClick={() => launch('maestro', false)}
            >
              ► NUEVA MARATÓN
            </button>
            {player.savedMaestro && (
              <button
                type="button"
                className="btn-play btn-play-resume pixel-font"
                onClick={() => launch('maestro', true)}
              >
                ↺ CONTINUAR ({player.savedMaestro.currentIndex}/{player.savedMaestro.questionIds.length})
              </button>
            )}
          </div>
        </article>

        {/* 3. SUPERVIVENCIA / DESAFÍO */}
        <article className="mode-card mode-magenta">
          <div className="mode-card-top">
            <SkullIcon size={36} />
            <div className="mode-meta">
              <div className="display-font mode-diff txt-mag">
                {survivalDifficulty === 'normal'
                  ? 'NORMAL · 5 ♥'
                  : survivalDifficulty === 'hard'
                  ? 'HARD · 3 ♥'
                  : 'DEMON · 1 ♥ + 25s'}
              </div>
              <h2 className="pixel-font mode-name">SURVIVAL</h2>
            </div>
            <div className="mode-best pixel-font">
              <span>BEST</span>
              <strong>{bestFor('survival')}</strong>
            </div>
          </div>
          <p className="mode-desc">
            Estilo <strong>Geometry Dash</strong>: aguanta la racha multiplicando puntos (x2, x3, x4, x5). Pierde todas tus vidas y es <strong>GAME OVER</strong>.
          </p>
          <div className="mode-options-row">
            <button
              type="button"
              className={`pill-opt pixel-font ${survivalDifficulty === 'normal' ? 'is-active-grn' : ''}`}
              onClick={() => setSurvivalDifficulty('normal')}
            >
              <HeartIcon filled size={12} /> 5 NORMAL
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${survivalDifficulty === 'hard' ? 'is-active-org' : ''}`}
              onClick={() => setSurvivalDifficulty('hard')}
            >
              <HeartIcon filled size={12} /> 3 HARD
            </button>
            <button
              type="button"
              className={`pill-opt pixel-font ${survivalDifficulty === 'demon' ? 'is-active-mag' : ''}`}
              onClick={() => setSurvivalDifficulty('demon')}
            >
              <BoltIcon size={12} /> 1 DEMON
            </button>
          </div>
          <button
            type="button"
            className="btn-play btn-play-mag pixel-font"
            onClick={() => launch('survival')}
          >
            ► INICIAR SURVIVAL
          </button>
        </article>

        {/* 4. MUNDOS POR TEMA + REPASO DE FALLOS */}
        <article className="mode-card mode-cyan">
          <div className="mode-card-top">
            <StarIcon size={34} color="#38F6FF" />
            <div className="mode-meta">
              <div className="display-font mode-diff txt-cyan">T1 — T12 · ENTRENAMIENTO</div>
              <h2 className="pixel-font mode-name">MUNDOS POR TEMA</h2>
            </div>
            <div className="mode-best pixel-font">
              <span>FALLOS</span>
              <strong className={wrongCount > 0 ? 'txt-mag' : 'txt-grn'}>{wrongCount}</strong>
            </div>
          </div>
          <p className="mode-desc">
            Entrena uno o varios temas concretos del temario oficial, o ataca directamente tu cola de <strong>preguntas falladas</strong>.
          </p>
          <div className="mode-cta-row">
            <button
              type="button"
              className="btn-play btn-play-cyan pixel-font"
              onClick={() => setShowTopicsPicker((v) => !v)}
            >
              {showTopicsPicker ? '▲ OCULTAR TEMAS' : '▼ ELEGIR TEMAS (T1-T12)'}
            </button>
            <button
              type="button"
              className="btn-play btn-play-review pixel-font"
              disabled={wrongCount === 0}
              onClick={() => launch('review')}
            >
              ↺ FALLOS ({wrongCount})
            </button>
          </div>
        </article>
      </section>

      {/* Full-width Study Bank Card (no game / read all answers & justifications) */}
      <article className="mode-card study-banner-card">
        <div className="study-banner-row">
          <div className="study-banner-info">
            <div className="display-font mode-diff txt-cyan">
              MODO LECTURA · SIN PARTIDA · {uniqueQuestions} ÚNICAS ({totalQuestions} TOTAL)
            </div>
            <h2 className="pixel-font mode-name">BANCO DE ESTUDIO</h2>
            <p className="mode-desc">
              Consulta <strong>todas las preguntas con sus respuestas correctas y justificaciones completas</strong> (página, cita textual y explicación). Incluye buscador, filtro por temas y modo <em>flashcard</em> para ocultar respuestas si quieres repasar.
            </p>
          </div>
          <button
            type="button"
            className="btn-play btn-play-cyan pixel-font study-banner-btn"
            onClick={onOpenStudy}
          >
            ► ABRIR BANCO DE ESTUDIO
          </button>
        </div>
      </article>

      {/* Expandable T1-T12 Selector */}
      {showTopicsPicker && (
        <section className="topics-drawer">
          <div className="topics-drawer-head">
            <h3 className="pixel-font txt-cyan">SELECCIONA TEMAS ({selectedTemas.length} ACT.)</h3>
            <div className="topics-quick-btns">
              <button
                type="button"
                className="btn-mini pixel-font"
                onClick={() => setSelectedTemas(themes.map((t) => t.id))}
              >
                TODOS
              </button>
              <button
                type="button"
                className="btn-mini pixel-font"
                onClick={() => setSelectedTemas([1, 2, 3, 4, 5, 6])}
              >
                T1–T6
              </button>
              <button
                type="button"
                className="btn-mini pixel-font"
                onClick={() => setSelectedTemas([7, 8, 9, 10, 11, 12])}
              >
                T7–T12
              </button>
            </div>
          </div>

          <div className="topics-grid">
            {themes.map((t) => {
              const active = selectedTemas.includes(t.id);
              const st = player.themeStats[t.id];
              const acc = st && st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : null;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`topic-tile ${active ? 'is-selected' : ''}`}
                  onClick={() => toggleTema(t.id)}
                >
                  <div className="topic-tile-top">
                    <span className="pixel-font topic-num">T{String(t.id).padStart(2, '0')}</span>
                    <span className="pixel-font topic-count">{t.count}Q</span>
                  </div>
                  <div className="topic-tile-title">{t.title}</div>
                  <div className="topic-tile-bar">
                    <div
                      className="topic-tile-fill"
                      style={{ width: `${acc ?? 0}%` }}
                    />
                  </div>
                  <div className="topic-tile-stat">
                    {acc !== null ? `${acc}% acierto (${st!.correct}/${st!.answered})` : 'Sin jugar aún'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="topics-launch-wrap">
            <button
              type="button"
              className="btn-play btn-play-grn pixel-font"
              onClick={() => launch('topics')}
            >
              ► JUGAR {selectedTemas.length} {selectedTemas.length === 1 ? 'TEMA' : 'TEMAS'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
