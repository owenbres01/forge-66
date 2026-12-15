import { useEffect, useState } from "react";
import { DayRing } from "../components";
import { difficultyLabel, frequencyLabel, formatWeight, habitStreak, isMobilityQuest, lastMobilitySession, levelProgress, powerLabel, programDayNumber, quoteFor, stageProgress, tasksForDate, xpForDifficulty } from "../logic";
import { useApp } from "../store";
import type { Habit, MobilitySession, TaskStatus, WorkoutSession } from "../types";

type Filter = "todo" | "done" | "skipped";

export function Home({ onLog, onMobility, onTransform }: { onLog: (habitId?: string) => void; onMobility: (habitId?: string) => void; onTransform: () => void }) {
  const { state, dispatch, media, today } = useApp();
  const [filter, setFilter] = useState<Filter>("todo");
  const [infoId, setInfoId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 1500);
    return () => window.clearTimeout(id);
  }, [toast]);
  const program = state.program;
  const profile = state.profile;
  if (!program || !profile) return null;

  const day = program.status === "completed" ? 66 : Math.min(66, Math.max(1, programDayNumber(program.startDate, today)));
  const progress = levelProgress(state.xp);
  const stage = stageProgress(state, today);
  const quote = quoteFor(today);
  const rows = tasksForDate(state, today);
  const visible = rows.filter((row) => row.task.status === filter);
  const info = rows.find((row) => row.habit.id === infoId) ?? null;

  return (
    <div className="screen" data-testid="home">
      <header className="topbar">
        <div className="who">
          {media.avatar ? <img className="avatar" src={media.avatar} alt="" /> : <div className="avatar fallback">O</div>}
          <div>
            <div className="kicker">Owen</div>
            <div className="who-title">Forge 66</div>
          </div>
        </div>
        <div className="top-pills">
          {program.hardMode && <span className="pill danger">Hard</span>}
          <span className="pill">GF</span>
        </div>
      </header>

      <section className="hero">
        <div data-testid="hero-day">
          <DayRing day={day} />
        </div>
        <div>
          <div className="hero-top">
            <span className="kicker">Day {day} of 66</span>
            <span className="streak-pill" data-testid="hero-streak">
              <span aria-hidden="true">🔥</span> {state.streak}
            </span>
          </div>
          <div className="power">
            <div className="power-top">
              <span>{powerLabel(profile.archetype)}</span>
              <strong className="num" data-testid="hero-xp">
                {state.xp}
              </strong>
            </div>
            <div className="bar" aria-hidden="true">
              <span style={{ width: `${progress.pct * 100}%` }} />
            </div>
            <div className="power-sub">
              Level {progress.level} · {progress.into}/{progress.need}
            </div>
          </div>
          <button type="button" className="stage-chip" onClick={onTransform}>
            {stage.current.name}
          </button>
        </div>
      </section>

      <blockquote className="quote">
        <span>{quote.category}</span>
        {quote.text}
      </blockquote>

      {program.status === "completed" ? (
        <section className="card center-card">
          <h2>Cycle complete</h2>
          <p className="muted">Sixty-six days are done. Your level, workouts, and photos stay for the next one.</p>
          <button type="button" className="btn" onClick={() => dispatch({ type: "RESTART", today, reason: "completed" })}>
            Start the next 66
          </button>
        </section>
      ) : (
        <>
          <div className="filters">
            {(["todo", "done", "skipped"] as Filter[]).map((item) => (
              <button key={item} type="button" className={filter === item ? "chip on" : "chip"} data-testid={`filter-${item}`} onClick={() => setFilter(item)}>
                {item === "todo" ? "To-do" : item === "done" ? "Done" : "Skipped"}
                <em>{rows.filter((row) => row.task.status === item).length}</em>
              </button>
            ))}
          </div>
          <div className="stack">
            {visible.length === 0 && <p className="empty">{filter === "todo" ? "Today is clear." : `Nothing ${filter} yet.`}</p>}
            {visible.map((row) => (
              <TaskCard
                key={row.habit.id}
                habit={row.habit}
                status={row.task.status}
                streak={habitStreak(row.habit, today, state.days, program.startDate)}
                last={lastLine(row.habit, state.workouts, state.mobilitySessions)}
                hard={program.hardMode}
                onToggle={() => {
                  if (row.task.status === "todo") {
                    dispatch({ type: "COMPLETE", today, habitId: row.habit.id });
                    setToast(`+${xpForDifficulty(row.habit.difficulty)} ${powerLabel(profile.archetype)}`);
                  } else {
                    dispatch({ type: "UNDO", today, habitId: row.habit.id });
                  }
                }}
                onSkip={() => dispatch({ type: "SKIP", today, habitId: row.habit.id })}
                onInfo={() => setInfoId(row.habit.id)}
                onLog={() => (isMobilityQuest(row.habit) ? onMobility(row.habit.id) : onLog(row.habit.id))}
              />
            ))}
          </div>
        </>
      )}

      {info && (
        <div className="sheet-back" onClick={() => setInfoId(null)} role="presentation">
          <div className="sheet" role="dialog" aria-label={info.habit.name} onClick={(event) => event.stopPropagation()}>
            <div className="sheet-head">
              <h2>
                {info.habit.icon} {info.habit.name}
              </h2>
              <button type="button" className="btn small ghost" onClick={() => setInfoId(null)}>
                Close
              </button>
            </div>
            <p>
              {frequencyLabel(info.habit.frequency)} · {difficultyLabel(info.habit.difficulty)} · {xpForDifficulty(info.habit.difficulty)} XP
            </p>
            <p>{info.habit.detail}</p>
            {info.habit.focusLifts.length > 0 && <p className="muted">Main lifts: {info.habit.focusLifts.join(", ")}</p>}
            {info.habit.category === "nutrition" && <p className="muted">Gluten-free is the rule, not a suggestion.</p>}
            <div className="row-actions">
              {info.task.status !== "done" && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    dispatch({ type: "COMPLETE", today, habitId: info.habit.id });
                    setInfoId(null);
                  }}
                >
                  Complete
                </button>
              )}
              {info.task.status === "todo" && (
                <button type="button" className="btn ghost" onClick={() => dispatch({ type: "SKIP", today, habitId: info.habit.id })}>
                  Skip{program.hardMode ? " · −XP" : ""}
                </button>
              )}
              {info.habit.workout && (
                <button type="button" className="btn ghost" onClick={() => onLog(info.habit.id)}>
                  Log sets
                </button>
              )}
              {isMobilityQuest(info.habit) && (
                <button type="button" className="btn ghost" onClick={() => onMobility(info.habit.id)}>
                  Log stretches
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function TaskCard({
  habit,
  status,
  streak,
  last,
  hard,
  onToggle,
  onSkip,
  onInfo,
  onLog,
}: {
  habit: Habit;
  status: TaskStatus;
  streak: number;
  last: string | null;
  hard: boolean;
  onToggle: () => void;
  onSkip: () => void;
  onInfo: () => void;
  onLog: () => void;
}) {
  return (
    <article className={`task ${status}`} data-testid={`task-${habit.name}`}>
      <button type="button" className="task-main" data-testid={`toggle-${habit.name}`} onClick={onToggle}>
        <span className="task-icon" aria-hidden="true">
          {status === "done" ? "✓" : habit.icon}
        </span>
        <span>
          <strong>{habit.name}</strong>
          <small>
            {frequencyLabel(habit.frequency)} · {difficultyLabel(habit.difficulty)}
            {last ? ` · ${last}` : ""}
          </small>
        </span>
        <span className="badge" aria-label={`${streak} streak`}>
          🔥 {streak}
        </span>
      </button>
      {status === "todo" && (
        <div className="task-actions">
          {(habit.workout || isMobilityQuest(habit)) && (
            <button type="button" className="btn small ghost" onClick={onLog}>
              Log
            </button>
          )}
          <button type="button" className="btn small ghost" onClick={onSkip}>
            Skip{hard ? " −XP" : ""}
          </button>
          <button type="button" className="btn small ghost" onClick={onInfo}>
            Info
          </button>
        </div>
      )}
      {status !== "todo" && (
        <div className="task-actions">
          <button type="button" className="btn small ghost" onClick={onToggle}>
            Undo
          </button>
        </div>
      )}
    </article>
  );
}

function lastLine(habit: Habit, workouts: WorkoutSession[], sessions: MobilitySession[]): string | null {
  if (isMobilityQuest(habit)) {
    const session = [...sessions].reverse().find((item) => item.habitId === habit.id || item.name === habit.name) ?? lastMobilitySession(sessions.filter((item) => item.habitId === habit.id));
    if (!session || session.stretches.length === 0) return null;
    return `Last ${session.stretches.length} stretch${session.stretches.length === 1 ? "" : "es"}`;
  }
  const session = [...workouts].reverse().find((item) => item.habitId === habit.id || item.name === habit.name);
  if (!session) return null;
  const exercise = session.exercises.find((item) => item.sets.some((set) => set.done && set.reps > 0));
  if (!exercise) return null;
  const top = exercise.sets.filter((set) => set.done && set.reps > 0).sort((a, b) => b.weight - a.weight)[0];
  if (!top) return null;
  return `Last ${exercise.name} ${formatWeight(top.weight)}×${top.reps}`;
}
