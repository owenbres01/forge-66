import { useEffect, useRef, useState } from "react";
import { BackButton, Sheet, WeightChart } from "../components";
import { MUSCLES } from "../data";
import { uid } from "../dates";
import { convertWeight, epley, exerciseHistory, formatWeight, lastSetsFor, lastWorkout, roundWeight, tasksForDate, xpForDifficulty } from "../logic";
import { clearDraft, loadDraft, saveDraft } from "../storage";
import { useApp } from "../store";
import type { Unit, WorkoutSession } from "../types";

interface DraftSet {
  id: string;
  weight: string;
  reps: string;
  done: boolean;
}

interface DraftExercise {
  exerciseId: string;
  name: string;
  sets: DraftSet[];
}

interface Draft {
  id: string;
  name: string;
  unit: Unit;
  startedAt: number;
  habitId?: string;
  apply: boolean;
  exercises: DraftExercise[];
}

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Draft;
  return typeof draft.id === "string" && typeof draft.name === "string" && Array.isArray(draft.exercises);
}

function clock(total: number): string {
  const safe = Math.max(0, total);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function blankDraft(name: string, habitId: string | undefined, unit: Unit, apply: boolean): Draft {
  return { id: uid(), name, unit, startedAt: Date.now(), habitId, apply, exercises: [] };
}

function draftFromSession(session: WorkoutSession, habitId: string | undefined, name: string, unit: Unit, apply: boolean): Draft {
  return {
    id: uid(),
    name,
    unit,
    startedAt: Date.now(),
    habitId,
    apply,
    exercises: session.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      sets: exercise.sets.map((set) => ({
        id: uid(),
        weight: formatWeight(roundWeight(convertWeight(set.weight, session.unit, unit))),
        reps: String(set.reps),
        done: false,
      })),
    })),
  };
}

export function WorkoutScreen({ habitId, onBack, onOpenExercise }: { habitId?: string; onBack: () => void; onOpenExercise: (id: string) => void }) {
  const { state, dispatch, today } = useApp();
  const unitDefault = state.profile?.unit ?? "lb";
  const [draft, setDraft] = useState<Draft | null>(() => {
    const saved = loadDraft<unknown>();
    return isDraft(saved) ? saved : null;
  });
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("All");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newMuscle, setNewMuscle] = useState("Chest");
  const [newEquip, setNewEquip] = useState("Dumbbell");
  const [error, setError] = useState<string | null>(null);
  const [finishedId, setFinishedId] = useState<string | null>(null);
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const seeded = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (finishedId) return;
    if (draft) saveDraft(draft);
    else clearDraft();
  }, [draft, finishedId]);

  useEffect(() => {
    if (seeded.current || draft || !habitId) return;
    seeded.current = true;
    const habit = state.habits.find((item) => item.id === habitId);
    if (!habit) return;
    const previous = [...state.workouts].reverse().find((item) => item.habitId === habit.id || item.name === habit.name);
    setDraft(previous ? draftFromSession(previous, habit.id, habit.name, unitDefault, true) : blankDraft(habit.name, habit.id, unitDefault, true));
  }, [draft, habitId, state.habits, state.workouts, unitDefault]);

  const finished = finishedId ? state.workouts.find((item) => item.id === finishedId) : undefined;
  if (finished) {
    return (
      <div className="screen">
        <BackButton label="Today" onBack={onBack} />
        <section className="card center-card">
          <p className="kicker">{finished.pr ? "Personal record" : "Session saved"}</p>
          <h1>{finished.name}</h1>
          <p className="muted">{finished.exercises.length} exercises logged. The chart updates on each lift.</p>
          <button type="button" className="btn" onClick={onBack}>
            Back to today
          </button>
        </section>
      </div>
    );
  }

  const due = tasksForDate(state, today).filter((row) => row.habit.workout && row.task.status === "todo");
  const recent = [...state.workouts].reverse().slice(0, 6);

  const updateDraft = (next: Draft) => {
    setDraft(next);
    setError(null);
  };

  const switchUnit = (unit: Unit) => {
    if (!draft || draft.unit === unit) return;
    updateDraft({
      ...draft,
      unit,
      exercises: draft.exercises.map((exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) => ({
          ...set,
          weight: set.weight.trim() === "" ? "" : formatWeight(roundWeight(convertWeight(Number(set.weight), draft.unit, unit))),
        })),
      })),
    });
  };

  const addExercise = (exerciseId: string, name: string) => {
    const base = draft ?? blankDraft("Workout", due[0]?.habit.id, unitDefault, due.length > 0);
    const previous = lastSetsFor(state.workouts, exerciseId);
    const sets: DraftSet[] = previous
      ? previous.sets.map((set) => ({
          id: uid(),
          weight: formatWeight(roundWeight(convertWeight(set.weight, previous.unit, base.unit))),
          reps: String(set.reps),
          done: false,
        }))
      : [{ id: uid(), weight: "", reps: "", done: false }];
    updateDraft({ ...base, exercises: [...base.exercises, { exerciseId, name, sets }] });
    setPicker(false);
  };

  const finish = () => {
    if (!draft) return;
    const exercises = draft.exercises
      .map((exercise) => ({
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        sets: exercise.sets.map((set) => ({
          id: set.id,
          weight: Number(set.weight) || 0,
          reps: Number(set.reps) || 0,
          done: set.done && (Number(set.reps) || 0) > 0,
        })),
      }))
      .filter((exercise) => exercise.sets.some((set) => set.done));
    if (exercises.length === 0) {
      setError("Check off at least one set with reps.");
      return;
    }
    const linked = due.find((row) => row.habit.id === draft.habitId) ?? due[0];
    const applyId = draft.apply && linked ? linked.habit.id : undefined;
    dispatch({
      type: "FINISH_WORKOUT",
      today,
      habitId: applyId,
      session: {
        id: draft.id,
        date: today,
        name: draft.name.trim() || "Workout",
        unit: draft.unit,
        exercises,
        habitId: applyId,
        finishedAt: new Date().toISOString(),
        pr: false,
      },
    });
    clearDraft();
    setDraft(null);
    setFinishedId(draft.id);
  };

  const library = state.exercises
    .filter((exercise) => (muscle === "All" || exercise.muscle === muscle) && exercise.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="screen">
      <BackButton label="Tools" onBack={onBack} />
      {!draft && (
        <>
          <header className="page-head">
            <p className="kicker">Sets · reps · load</p>
            <h1>Logger</h1>
          </header>
          <div className="row-actions">
            <button type="button" className="btn" data-testid="start-workout" onClick={() => updateDraft(blankDraft(due[0]?.habit.name ?? "Workout", due[0]?.habit.id, unitDefault, due.length > 0))}>
              Start empty
            </button>
            {lastWorkout(state.workouts) && (
              <button
                type="button"
                className="btn ghost"
                data-testid="repeat-workout"
                onClick={() => {
                  const last = lastWorkout(state.workouts);
                  if (!last) return;
                  updateDraft(draftFromSession(last, due[0]?.habit.id, last.name, unitDefault, due.length > 0));
                }}
              >
                Repeat last
              </button>
            )}
          </div>
          {recent.length > 0 && (
            <section className="card">
              <h2>Recent</h2>
              {recent.map((session) => (
                <button key={session.id} type="button" className="link-row" onClick={() => session.exercises[0] && onOpenExercise(session.exercises[0].exerciseId)}>
                  <strong>{session.name}</strong>
                  <small>
                    {session.date} · {session.exercises.length} lifts{session.pr ? " · PR" : ""}
                  </small>
                </button>
              ))}
            </section>
          )}
          <Library
            query={query}
            muscle={muscle}
            library={library}
            onQuery={setQuery}
            onMuscle={setMuscle}
            onOpen={onOpenExercise}
            onCreate={() => {
              setCreating(true);
              setPicker(true);
            }}
          />
        </>
      )}

      {draft && (
        <>
          <header className="page-head">
            <p className="kicker">{clock(Math.floor((now - draft.startedAt) / 1000))}</p>
            <input aria-label="Workout name" value={draft.name} onChange={(event) => updateDraft({ ...draft, name: event.target.value })} />
          </header>
          <div className="seg">
            {(["lb", "kg"] as Unit[]).map((unit) => (
              <button key={unit} type="button" className={draft.unit === unit ? "on" : ""} onClick={() => switchUnit(unit)}>
                {unit}
              </button>
            ))}
          </div>
          {restUntil && restUntil > now && (
            <div className="rest">
              Rest {clock(Math.ceil((restUntil - now) / 1000))}
              <button type="button" className="btn small ghost" onClick={() => setRestUntil(null)}>
                Skip
              </button>
            </div>
          )}
          <div className="stack">
            {draft.exercises.map((exercise, exerciseIndex) => (
              <section key={`${exercise.exerciseId}-${exerciseIndex}`} className="card">
                <div className="section-head">
                  <button type="button" className="text-button" onClick={() => onOpenExercise(exercise.exerciseId)}>
                    <strong>{exercise.name}</strong>
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => updateDraft({ ...draft, exercises: draft.exercises.filter((_, index) => index !== exerciseIndex) })}
                  >
                    Remove
                  </button>
                </div>
                {exercise.sets.map((set, setIndex) => (
                  <div key={set.id} className="set-row">
                    <span>{setIndex + 1}</span>
                    <input
                      aria-label={`${exercise.name} set ${setIndex + 1} weight`}
                      inputMode="decimal"
                      placeholder={draft.unit}
                      value={set.weight}
                      onChange={(event) => patchSet(draft, exerciseIndex, set.id, { weight: event.target.value }, updateDraft)}
                    />
                    <input
                      aria-label={`${exercise.name} set ${setIndex + 1} reps`}
                      inputMode="numeric"
                      placeholder="reps"
                      value={set.reps}
                      onChange={(event) => patchSet(draft, exerciseIndex, set.id, { reps: event.target.value }, updateDraft)}
                    />
                    <button
                      type="button"
                      className={set.done ? "check on" : "check"}
                      aria-label={set.done ? "Set done" : "Mark set done"}
                      onClick={() => {
                        const done = !set.done;
                        patchSet(draft, exerciseIndex, set.id, { done }, updateDraft);
                        if (done) setRestUntil(Date.now() + 90_000);
                      }}
                    >
                      ✓
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn small ghost"
                  onClick={() => {
                    const previous = exercise.sets[exercise.sets.length - 1];
                    const sets = [...exercise.sets, { id: uid(), weight: previous?.weight ?? "", reps: previous?.reps ?? "", done: false }];
                    updateDraft({
                      ...draft,
                      exercises: draft.exercises.map((item, index) => (index === exerciseIndex ? { ...item, sets } : item)),
                    });
                  }}
                >
                  Add set
                </button>
              </section>
            ))}
          </div>
          <button type="button" className="btn ghost" data-testid="add-exercise" onClick={() => setPicker(true)}>
            Add exercise
          </button>
          {due.length > 0 && (
            <label className="checkline">
              <input
                type="checkbox"
                checked={draft.apply}
                onChange={(event) => updateDraft({ ...draft, apply: event.target.checked, habitId: draft.habitId ?? due[0].habit.id })}
              />
              <span>
                Count toward{" "}
                <select value={draft.habitId ?? due[0].habit.id} onChange={(event) => updateDraft({ ...draft, habitId: event.target.value, apply: true })}>
                  {due.map((row) => (
                    <option key={row.habit.id} value={row.habit.id}>
                      {row.habit.name} (+{xpForDifficulty(row.habit.difficulty)} XP)
                    </option>
                  ))}
                </select>
              </span>
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <div className="row-actions">
            <button type="button" className="btn" data-testid="finish-workout" onClick={finish}>
              Finish workout
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                clearDraft();
                setDraft(null);
              }}
            >
              Discard
            </button>
          </div>
        </>
      )}

      {picker && (
        <Sheet title={creating ? "New exercise" : "Add exercise"} onClose={() => { setPicker(false); setCreating(false); }}>
          {creating ? (
            <div className="stack">
              <input aria-label="Exercise name" placeholder="Exercise name" value={newName} onChange={(event) => setNewName(event.target.value)} />
              <select aria-label="Muscle" value={newMuscle} onChange={(event) => setNewMuscle(event.target.value)}>
                {MUSCLES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <input aria-label="Equipment" placeholder="Equipment" value={newEquip} onChange={(event) => setNewEquip(event.target.value)} />
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const name = newName.trim();
                  if (!name) return;
                  const id = `ex-${uid()}`;
                  dispatch({ type: "ADD_EXERCISE", today, exercise: { id, name, muscle: newMuscle, equipment: newEquip.trim() || "Other", custom: true } });
                  addExercise(id, name);
                  setCreating(false);
                  setNewName("");
                }}
              >
                Save and add
              </button>
            </div>
          ) : (
            <>
              <input aria-label="Search exercises" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
              <div className="day-row wrap">
                {["All", ...MUSCLES].map((item) => (
                  <button key={item} type="button" className={muscle === item ? "chip on" : "chip"} onClick={() => setMuscle(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <button type="button" className="btn small ghost" onClick={() => setCreating(true)}>
                New exercise
              </button>
              <div className="stack tight">
                {library.map((exercise) => (
                  <button key={exercise.id} type="button" className="link-row" onClick={() => addExercise(exercise.id, exercise.name)}>
                    <strong>{exercise.name}</strong>
                    <small>
                      {exercise.muscle} · {exercise.equipment}
                    </small>
                  </button>
                ))}
              </div>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

function Library({
  query,
  muscle,
  library,
  onQuery,
  onMuscle,
  onOpen,
  onCreate,
}: {
  query: string;
  muscle: string;
  library: { id: string; name: string; muscle: string }[];
  onQuery: (value: string) => void;
  onMuscle: (value: string) => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <section className="card">
      <div className="section-head">
        <h2>Library</h2>
        <button type="button" className="btn small ghost" onClick={onCreate}>
          New
        </button>
      </div>
      <input aria-label="Search library" placeholder="Search exercises" value={query} onChange={(event) => onQuery(event.target.value)} />
      <div className="day-row wrap">
        {["All", ...MUSCLES].map((item) => (
          <button key={item} type="button" className={muscle === item ? "chip on" : "chip"} onClick={() => onMuscle(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className="stack tight scroll-list">
        {library.map((exercise) => (
          <button key={exercise.id} type="button" className="link-row" onClick={() => onOpen(exercise.id)}>
            <strong>{exercise.name}</strong>
            <small>{exercise.muscle}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function patchSet(draft: Draft, exerciseIndex: number, setId: string, patch: Partial<DraftSet>, update: (draft: Draft) => void) {
  update({
    ...draft,
    exercises: draft.exercises.map((exercise, index) =>
      index === exerciseIndex ? { ...exercise, sets: exercise.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)) } : exercise,
    ),
  });
}

export function ExerciseScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { state, dispatch } = useApp();
  const unit = state.profile?.unit ?? "lb";
  const exercise = state.exercises.find((item) => item.id === id);
  const history = exerciseHistory(state.workouts, id, unit);
  let best = { weight: 0, reps: 0, estimate: 0, date: "" };
  for (const row of history) {
    for (const set of row.sets) {
      const estimate = epley(set.weight, set.reps);
      if (estimate > best.estimate) best = { weight: set.weight, reps: set.reps, estimate, date: row.date };
    }
  }
  const heaviest = history.reduce((max, row) => Math.max(max, row.topWeight), 0);

  return (
    <div className="screen">
      <BackButton label="Logger" onBack={onBack} />
      <header className="page-head">
        <p className="kicker">{exercise?.muscle ?? "Exercise"}</p>
        <h1>{exercise?.name ?? history[0]?.sessionName ?? "Exercise"}</h1>
      </header>
      <div className="stat-grid">
        <div className="stat">
          <span>Heaviest</span>
          <strong className="num">
            {formatWeight(heaviest)} {unit}
          </strong>
        </div>
        <div className="stat">
          <span>Best set</span>
          <strong className="num">{best.estimate > 0 ? `${formatWeight(best.weight)}×${best.reps}` : "—"}</strong>
        </div>
        <div className="stat">
          <span>Est. 1RM</span>
          <strong className="num">{best.estimate > 0 ? formatWeight(best.estimate) : "—"}</strong>
        </div>
      </div>
      <section className="card">
        <h2>Top weight</h2>
        <WeightChart points={history.map((row) => ({ date: row.date, value: row.topWeight }))} unit={unit} />
      </section>
      <section className="stack">
        {[...history].reverse().map((row) => (
          <article key={row.sessionId} className="card">
            <div className="section-head">
              <strong>{row.date}</strong>
              <button type="button" className="btn small danger" onClick={() => dispatch({ type: "DELETE_WORKOUT", today: row.date, id: row.sessionId })}>
                Delete
              </button>
            </div>
            <p className="muted">{row.sessionName}</p>
            <p>{row.sets.map((set) => `${formatWeight(set.weight)}×${set.reps}`).join("  ·  ")}</p>
          </article>
        ))}
        {history.length === 0 && <p className="empty">No sessions for this lift yet.</p>}
      </section>
    </div>
  );
}
