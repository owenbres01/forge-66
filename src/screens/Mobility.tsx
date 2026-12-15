import { useEffect, useRef, useState } from "react";
import { BackButton, Sheet } from "../components";
import { STRETCH_AREAS } from "../data";
import { uid } from "../dates";
import {
  buildMobilityPlan,
  lastMobilitySession,
  openMobilityQuest,
  powerLabel,
  routinePlanStretches,
  stretchHistory,
  xpForDifficulty,
  type PlanStretch,
  type TimerStep,
} from "../logic";
import { clearMobilityDraft, loadMobilityDraft, saveMobilityDraft } from "../storage";
import { useApp } from "../store";
import type { MobilityRoutine, MobilityStretchLog, Stretch } from "../types";

interface DraftItem {
  key: string;
  stretchId: string;
  name: string;
  cue: string;
  perSide: boolean;
  seconds: string;
  sides: string;
}

interface Draft {
  id: string;
  name: string;
  routineId?: string;
  habitId?: string;
  apply: boolean;
  items: DraftItem[];
}

interface LiveSession {
  id: string;
  name: string;
  habitId?: string;
  apply: boolean;
  logs: MobilityStretchLog[];
  plan: TimerStep[];
  returnTo: "home" | "edit";
}

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Draft;
  return typeof draft.id === "string" && typeof draft.name === "string" && Array.isArray(draft.items);
}

function itemFromStretch(stretch: Stretch, seconds = stretch.defaultSeconds, sides = stretch.perSide ? 2 : 1): DraftItem {
  return {
    key: uid(),
    stretchId: stretch.id,
    name: stretch.name,
    cue: stretch.cue,
    perSide: stretch.perSide,
    seconds: String(seconds),
    sides: String(sides),
  };
}

function toPlan(items: DraftItem[]): PlanStretch[] {
  return items.map((item) => ({
    stretchId: item.stretchId,
    name: item.name,
    cue: item.cue,
    seconds: Number(item.seconds) || 0,
    sides: Number(item.sides) || 1,
    perSide: item.perSide,
  }));
}

function toLog(items: DraftItem[]): MobilityStretchLog[] {
  return items
    .map((item) => ({
      stretchId: item.stretchId,
      name: item.name,
      seconds: Number(item.seconds) || 0,
      sides: Number(item.sides) || 1,
      perSide: item.perSide,
    }))
    .filter((item) => item.name.trim() && item.seconds > 0);
}

function clock(total: number): string {
  const safe = Math.max(0, total);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function prettyDuration(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes <= 0) return `${seconds}s`;
  if (seconds === 0) return `${minutes} min`;
  return `${minutes}m ${seconds}s`;
}

let sharedAudio: AudioContext | null = null;

function transitionCue() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      sharedAudio ??= new AudioCtx();
      const ctx = sharedAudio;
      void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 784;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch {
    // A missing audio device should not stop the timer.
  }
  try {
    navigator.vibrate?.(80);
  } catch {
    // Vibration is optional.
  }
}

export function MobilityScreen({ habitId, onBack, onOpenStretch }: { habitId?: string; onBack: () => void; onOpenStretch: (id: string) => void }) {
  const { state, dispatch, today } = useApp();
  const quest = openMobilityQuest(state, today);
  const linkedHabit = habitId ? state.habits.find((habit) => habit.id === habitId) : undefined;
  const defaultHabitId = linkedHabit && quest?.id === linkedHabit.id ? linkedHabit.id : quest?.id;
  const [draft, setDraft] = useState<Draft | null>(() => {
    const saved = loadMobilityDraft<unknown>();
    return isDraft(saved) ? saved : null;
  });
  const [live, setLive] = useState<LiveSession | null>(null);
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("All");
  const [picker, setPicker] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newArea, setNewArea] = useState("Hips");
  const [newCue, setNewCue] = useState("");
  const [newSeconds, setNewSeconds] = useState("30");
  const [newPerSide, setNewPerSide] = useState(true);
  const advanced = useRef(false);
  const finishing = useRef(false);
  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    if (live || savedId) return;
    if (draft) saveMobilityDraft(draft);
    else clearMobilityDraft();
  }, [draft, live, savedId]);

  useEffect(() => {
    advanced.current = false;
  }, [endsAt]);

  useEffect(() => {
    if (!running || endsAt === null || !live) return;
    const tick = () => {
      const remain = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(remain);
      if (remain > 0 || advanced.current) return;
      advanced.current = true;
      const current = liveRef.current;
      if (!current) return;
      const next = index + 1;
      if (next >= current.plan.length) {
        finishLive(current);
        return;
      }
      transitionCue();
      const step = current.plan[next];
      setIndex(next);
      setLeft(step.seconds);
      setEndsAt(Date.now() + step.seconds * 1000);
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [running, endsAt, live, index]);

  useEffect(() => {
    if (!live) return;
    let released = false;
    let sentinel: WakeLockSentinel | null = null;
    const request = () => {
      if (!("wakeLock" in navigator) || released) return;
      void navigator.wakeLock
        .request("screen")
        .then((lock) => {
          if (released) {
            void lock.release();
            return;
          }
          sentinel = lock;
        })
        .catch(() => {
          // The browser can refuse a wake lock. The timer still runs.
        });
    };
    request();
    const onVisible = () => {
      if (document.visibilityState === "visible") request();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release();
    };
  }, [live]);

  const finishLive = (session: LiveSession) => {
    if (finishing.current) return;
    finishing.current = true;
    const applyId = session.apply ? session.habitId : undefined;
    dispatch({
      type: "FINISH_MOBILITY",
      today,
      habitId: applyId,
      session: {
        id: session.id,
        date: today,
        name: session.name.trim() || "Mobility",
        stretches: session.logs,
        habitId: applyId,
        finishedAt: new Date().toISOString(),
      },
    });
    clearMobilityDraft();
    setDraft(null);
    setLive(null);
    setRunning(false);
    setEndsAt(null);
    setSavedId(session.id);
  };

  const begin = (session: LiveSession) => {
    const first = session.plan[0];
    if (!first) {
      setError("Add at least one stretch with a hold time.");
      return;
    }
    finishing.current = false;
    setError(null);
    setSavedId(null);
    setLive(session);
    setIndex(0);
    setLeft(first.seconds);
    setRunning(true);
    setEndsAt(Date.now() + first.seconds * 1000);
  };

  const startItems = (name: string, items: DraftItem[], returnTo: "home" | "edit") => {
    const logs = toLog(items);
    const plan = buildMobilityPlan(toPlan(items), state.mobilityRestSeconds);
    if (!logs.length || !plan.length) {
      setError("Add at least one stretch with a hold time.");
      return;
    }
    begin({
      id: uid(),
      name: name.trim() || "Mobility",
      habitId: defaultHabitId,
      apply: Boolean(defaultHabitId),
      logs,
      plan,
      returnTo,
    });
  };

  const startRoutine = (routine: MobilityRoutine) => {
    const planStretches = routinePlanStretches(routine, state.stretches);
    const plan = buildMobilityPlan(planStretches, state.mobilityRestSeconds);
    const logs: MobilityStretchLog[] = planStretches
      .filter((item) => item.seconds > 0)
      .map((item) => ({
        stretchId: item.stretchId,
        name: item.name,
        seconds: item.seconds,
        sides: item.sides,
        perSide: item.perSide,
      }));
    if (!plan.length) return;
    begin({
      id: uid(),
      name: routine.name,
      habitId: defaultHabitId,
      apply: Boolean(defaultHabitId),
      logs,
      plan,
      returnTo: "home",
    });
  };

  const blankDraft = (name: string): Draft => ({
    id: uid(),
    name,
    habitId: defaultHabitId,
    apply: Boolean(defaultHabitId),
    items: [],
  });

  const saved = savedId ? state.mobilitySessions.find((session) => session.id === savedId) : undefined;
  if (saved) {
    const questDone = saved.habitId ? state.days[today]?.tasks[saved.habitId]?.status === "done" : false;
    const habit = saved.habitId ? state.habits.find((item) => item.id === saved.habitId) : undefined;
    return (
      <div className="screen">
        <BackButton label={habitId ? "Today" : "Tools"} onBack={onBack} />
        <section className="card center-card">
          <p className="kicker">Session saved</p>
          <h1>{saved.name}</h1>
          <p className="muted">
            {saved.stretches.length} stretch{saved.stretches.length === 1 ? "" : "es"} logged.
          </p>
          {questDone && habit && (
            <p>
              {habit.name} is done · +{xpForDifficulty(habit.difficulty)} {powerLabel(state.profile?.archetype)}
            </p>
          )}
          <button type="button" className="btn" onClick={onBack}>
            {habitId ? "Back to today" : "Back to tools"}
          </button>
        </section>
      </div>
    );
  }

  if (live) {
    const step = live.plan[index];
    if (!step) return null;
    const spentBefore = live.plan.slice(0, index).reduce((sum, item) => sum + item.seconds, 0);
    const total = live.plan.reduce((sum, item) => sum + item.seconds, 0);
    const overall = total > 0 ? Math.min(1, (spentBefore + (step.seconds - left)) / total) : 0;
    const jump = (nextIndex: number, announce: boolean) => {
      if (nextIndex < 0) return;
      if (nextIndex >= live.plan.length) {
        finishLive(live);
        return;
      }
      if (announce) transitionCue();
      const next = live.plan[nextIndex];
      setIndex(nextIndex);
      setLeft(next.seconds);
      setRunning(true);
      setEndsAt(Date.now() + next.seconds * 1000);
    };
    return (
      <div className="screen timer-screen" data-testid="stretch-timer">
        <div className="timer-top">
          <BackButton
            label="Exit"
            onBack={() => {
              const backHome = live.returnTo === "home";
              setLive(null);
              setRunning(false);
              setEndsAt(null);
              if (backHome) setDraft(null);
            }}
          />
          <p className="kicker">{live.name}</p>
        </div>
        <p className="label">{step.label}</p>
        <h1>{step.kind === "hold" ? step.name : step.kind === "switch" ? "Switch sides" : step.name}</h1>
        <ProgressRing left={left} total={step.seconds} kind={step.kind} label={`${clock(left)} remaining`} />
        <p className="cue">{step.kind === "rest" && step.label === "Next stretch" ? `Up next · ${step.name}` : step.cue}</p>
        <div className="bar timer-bar" aria-hidden="true">
          <span style={{ width: `${overall * 100}%` }} />
        </div>
        <p className="muted">
          {index + 1} of {live.plan.length}
        </p>
        <div className="row-actions">
          {running ? (
            <button
              type="button"
              className="btn"
              data-testid="pause-timer"
              onClick={() => {
                setLeft(Math.max(0, Math.ceil(((endsAt ?? Date.now()) - Date.now()) / 1000)));
                setRunning(false);
                setEndsAt(null);
              }}
            >
              Pause
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              data-testid="resume-timer"
              onClick={() => {
                setEndsAt(Date.now() + left * 1000);
                setRunning(true);
              }}
            >
              Resume
            </button>
          )}
          <button type="button" className="btn ghost" data-testid="skip-timer" onClick={() => jump(index + 1, true)}>
            Skip
          </button>
          <button type="button" className="btn ghost" data-testid="back-step" disabled={index === 0} onClick={() => jump(index - 1, false)}>
            Back
          </button>
        </div>
      </div>
    );
  }

  const library = state.stretches
    .filter((stretch) => (area === "All" || stretch.area === area) && stretch.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const last = lastMobilitySession(state.mobilitySessions);

  const updateDraft = (next: Draft) => {
    setDraft(next);
    setError(null);
  };

  const addToDraft = (stretch: Stretch) => {
    const base = draft ?? blankDraft("Mobility");
    updateDraft({ ...base, items: [...base.items, itemFromStretch(stretch)] });
    setPicker(false);
    setCreating(false);
  };

  const logDraft = () => {
    if (!draft) return;
    const logs = toLog(draft.items);
    if (!logs.length) {
      setError("Add at least one stretch with a hold time.");
      return;
    }
    const applyId = draft.apply ? draft.habitId ?? defaultHabitId : undefined;
    const id = draft.id;
    dispatch({
      type: "FINISH_MOBILITY",
      today,
      habitId: applyId,
      session: {
        id,
        date: today,
        name: draft.name.trim() || "Mobility",
        stretches: logs,
        habitId: applyId,
        finishedAt: new Date().toISOString(),
      },
    });
    clearMobilityDraft();
    setDraft(null);
    setSavedId(id);
  };

  const saveRoutine = () => {
    if (!draft?.routineId) return;
    const routine = state.routines.find((item) => item.id === draft.routineId);
    if (!routine) return;
    const stretches = toLog(draft.items);
    if (!stretches.length) {
      setError("A routine needs at least one stretch.");
      return;
    }
    dispatch({
      type: "UPDATE_ROUTINE",
      today,
      routine: {
        ...routine,
        name: draft.name.trim() || routine.name,
        stretches: stretches.map((item) => ({ stretchId: item.stretchId, seconds: item.seconds, sides: item.sides })),
      },
    });
    setError(null);
  };

  return (
    <div className="screen" data-testid="mobility-screen">
      <BackButton label={habitId ? "Today" : "Tools"} onBack={onBack} />
      {!draft && (
        <>
          <header className="page-head">
            <p className="kicker">Stretch · hold · breathe</p>
            <h1>Mobility</h1>
          </header>
          <div className="stack">
            {state.routines.map((routine) => {
              const total = buildMobilityPlan(routinePlanStretches(routine, state.stretches), state.mobilityRestSeconds).reduce((sum, step) => sum + step.seconds, 0);
              return (
                <section key={routine.id} className="card">
                  <div className="section-head">
                    <h2>{routine.name}</h2>
                    <span className="muted">{prettyDuration(total)}</span>
                  </div>
                  <p className="muted">{routine.blurb}</p>
                  <div className="row-actions">
                    <button type="button" className="btn" data-testid={`start-${routine.id}`} onClick={() => startRoutine(routine)}>
                      Start
                    </button>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        const items = routinePlanStretches(routine, state.stretches).map((item) =>
                          itemFromStretch(
                            {
                              id: item.stretchId,
                              name: item.name,
                              area: "",
                              cue: item.cue,
                              defaultSeconds: item.seconds,
                              perSide: item.perSide,
                            },
                            item.seconds,
                            item.sides,
                          ),
                        );
                        updateDraft({ id: uid(), name: routine.name, routineId: routine.id, habitId: defaultHabitId, apply: Boolean(defaultHabitId), items });
                      }}
                    >
                      Edit
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
          <section className="card">
            <div className="section-head">
              <h2>Transition rest</h2>
              <strong className="num">{state.mobilityRestSeconds}s</strong>
            </div>
            <div className="day-row wrap">
              {[0, 5, 8, 10, 15].map((seconds) => (
                <button
                  key={seconds}
                  type="button"
                  className={state.mobilityRestSeconds === seconds ? "chip on" : "chip"}
                  onClick={() => dispatch({ type: "SET_MOBILITY_REST", today, seconds })}
                >
                  {seconds}s
                </button>
              ))}
            </div>
          </section>
          <div className="row-actions">
            <button type="button" className="btn" onClick={() => updateDraft(blankDraft(quest?.name ?? "Mobility"))}>
              Start empty
            </button>
            {last && (
              <button
                type="button"
                className="btn ghost"
                data-testid="repeat-mobility"
                onClick={() => {
                  updateDraft({
                    id: uid(),
                    name: last.name,
                    habitId: defaultHabitId ?? last.habitId,
                    apply: Boolean(defaultHabitId ?? last.habitId),
                    items: last.stretches.map((item) => {
                      const stretch = state.stretches.find((entry) => entry.id === item.stretchId);
                      return itemFromStretch(
                        stretch ?? { id: item.stretchId, name: item.name, area: "", cue: "", defaultSeconds: item.seconds, perSide: item.perSide },
                        item.seconds,
                        item.sides,
                      );
                    }),
                  });
                }}
              >
                Repeat last
              </button>
            )}
          </div>
          <Library
            query={query}
            area={area}
            library={library}
            onQuery={setQuery}
            onArea={setArea}
            onOpen={onOpenStretch}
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
            <p className="kicker">{draft.routineId ? "Edit routine" : "Session"}</p>
            <input aria-label="Session name" value={draft.name} onChange={(event) => updateDraft({ ...draft, name: event.target.value })} />
          </header>
          <div className="stack">
            {draft.items.map((item, itemIndex) => (
              <section key={item.key} className="card">
                <div className="section-head">
                  <button type="button" className="text-button" onClick={() => onOpenStretch(item.stretchId)}>
                    <strong>{item.name}</strong>
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => updateDraft({ ...draft, items: draft.items.filter((entry) => entry.key !== item.key) })}
                  >
                    Remove
                  </button>
                </div>
                <p className="muted">{item.perSide ? "Each side" : "Hold"}</p>
                <div className="hold-grid">
                  <label>
                    <span className="label">Seconds</span>
                    <input
                      aria-label={`${item.name} seconds`}
                      inputMode="numeric"
                      value={item.seconds}
                      onChange={(event) => {
                        const items = draft.items.map((entry, index) => (index === itemIndex ? { ...entry, seconds: event.target.value } : entry));
                        updateDraft({ ...draft, items });
                      }}
                    />
                  </label>
                  <label>
                    <span className="label">{item.perSide ? "Sides" : "Rounds"}</span>
                    <input
                      aria-label={`${item.name} ${item.perSide ? "sides" : "rounds"}`}
                      inputMode="numeric"
                      value={item.sides}
                      onChange={(event) => {
                        const items = draft.items.map((entry, index) => (index === itemIndex ? { ...entry, sides: event.target.value } : entry));
                        updateDraft({ ...draft, items });
                      }}
                    />
                  </label>
                </div>
              </section>
            ))}
          </div>
          <button type="button" className="btn ghost" onClick={() => setPicker(true)}>
            Add stretch
          </button>
          {quest && (
            <label className="checkline">
              <input
                type="checkbox"
                checked={draft.apply}
                onChange={(event) => updateDraft({ ...draft, apply: event.target.checked, habitId: draft.habitId ?? quest.id })}
              />
              <span>
                Count toward {quest.name} (+{xpForDifficulty(quest.difficulty)} {powerLabel(state.profile?.archetype)})
              </span>
            </label>
          )}
          {error && <p className="error">{error}</p>}
          <div className="row-actions">
            <button type="button" className="btn" data-testid="start-mobility-timer" onClick={() => startItems(draft.name, draft.items, "edit")}>
              Start timer
            </button>
            {draft.routineId && (
              <button type="button" className="btn ghost" onClick={saveRoutine}>
                Save routine
              </button>
            )}
            <button type="button" className="btn ghost" onClick={logDraft}>
              Log session
            </button>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                clearMobilityDraft();
                setDraft(null);
                setError(null);
              }}
            >
              Discard
            </button>
          </div>
        </>
      )}

      {picker && (
        <Sheet title={creating ? "New stretch" : "Add stretch"} onClose={() => { setPicker(false); setCreating(false); }}>
          {creating ? (
            <div className="stack">
              <input aria-label="Stretch name" placeholder="Stretch name" value={newName} onChange={(event) => setNewName(event.target.value)} />
              <select aria-label="Target area" value={newArea} onChange={(event) => setNewArea(event.target.value)}>
                {STRETCH_AREAS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <textarea aria-label="How to" placeholder="Short how-to" rows={3} value={newCue} onChange={(event) => setNewCue(event.target.value)} />
              <input aria-label="Default seconds" inputMode="numeric" value={newSeconds} onChange={(event) => setNewSeconds(event.target.value)} />
              <label className="checkline">
                <input type="checkbox" checked={newPerSide} onChange={(event) => setNewPerSide(event.target.checked)} />
                <span>Each side</span>
              </label>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const name = newName.trim();
                  if (!name || state.stretches.some((item) => item.name.toLowerCase() === name.toLowerCase())) return;
                  const id = `st-${uid()}`;
                  const stretch: Stretch = {
                    id,
                    name,
                    area: newArea,
                    cue: newCue.trim(),
                    defaultSeconds: Number(newSeconds) || 30,
                    perSide: newPerSide,
                    custom: true,
                  };
                  dispatch({ type: "ADD_STRETCH", today, stretch });
                  if (draft) addToDraft(stretch);
                  else {
                    setPicker(false);
                    setCreating(false);
                  }
                  setNewName("");
                  setNewCue("");
                  setNewSeconds("30");
                }}
              >
                Save and add
              </button>
            </div>
          ) : (
            <>
              <input aria-label="Search stretches" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
              <div className="day-row wrap">
                {["All", ...STRETCH_AREAS].map((item) => (
                  <button key={item} type="button" className={area === item ? "chip on" : "chip"} onClick={() => setArea(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <button type="button" className="btn small ghost" onClick={() => setCreating(true)}>
                New stretch
              </button>
              <div className="stack tight">
                {library.map((stretch) => (
                  <button key={stretch.id} type="button" className="link-row" onClick={() => addToDraft(stretch)}>
                    <strong>{stretch.name}</strong>
                    <small>
                      {stretch.area} · {stretch.defaultSeconds}s{stretch.perSide ? " · each side" : ""}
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
  area,
  library,
  onQuery,
  onArea,
  onOpen,
  onCreate,
}: {
  query: string;
  area: string;
  library: Stretch[];
  onQuery: (value: string) => void;
  onArea: (value: string) => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <section className="card" data-testid="stretch-library">
      <div className="section-head">
        <h2>Stretch library</h2>
        <button type="button" className="btn small ghost" onClick={onCreate}>
          New
        </button>
      </div>
      <input aria-label="Search library" placeholder="Search stretches" value={query} onChange={(event) => onQuery(event.target.value)} />
      <div className="day-row wrap">
        {["All", ...STRETCH_AREAS].map((item) => (
          <button key={item} type="button" className={area === item ? "chip on" : "chip"} onClick={() => onArea(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className="stack tight">
        {library.map((stretch) => (
          <button key={stretch.id} type="button" className="link-row" onClick={() => onOpen(stretch.id)}>
            <strong>{stretch.name}</strong>
            <small>
              {stretch.area} · {stretch.defaultSeconds}s{stretch.perSide ? " · each side" : ""}
            </small>
            <small className="cue-line">{stretch.cue}</small>
          </button>
        ))}
        {library.length === 0 && <p className="empty">No stretches match.</p>}
      </div>
    </section>
  );
}

function ProgressRing({ left, total, kind, label }: { left: number; total: number; kind: TimerStep["kind"]; label: string }) {
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const pct = total <= 0 ? 0 : Math.max(0, Math.min(1, left / total));
  return (
    <svg className="ring progress-ring" viewBox="0 0 120 120" role="img" aria-label={label} data-kind={kind}>
      <circle className="ring-track" cx="60" cy="60" r={radius} />
      <circle className="ring-value" cx="60" cy="60" r={radius} strokeDasharray={`${circ * pct} ${circ}`} />
      <text className="ring-time" x="60" y="66" textAnchor="middle">
        {clock(left)}
      </text>
    </svg>
  );
}

export function StretchScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { state, dispatch } = useApp();
  const stretch = state.stretches.find((item) => item.id === id);
  const history = stretchHistory(state.mobilitySessions, id);
  return (
    <div className="screen">
      <BackButton label="Mobility" onBack={onBack} />
      <header className="page-head">
        <p className="kicker">{stretch?.area ?? "Stretch"}</p>
        <h1>{stretch?.name ?? history[0]?.sessionName ?? "Stretch"}</h1>
      </header>
      {stretch && <p className="muted">{stretch.cue}</p>}
      {stretch && (
        <p className="muted">
          Default {stretch.defaultSeconds}s{stretch.perSide ? " each side" : ""}
        </p>
      )}
      <section className="stack">
        {[...history].reverse().map((row) => (
          <article key={row.sessionId} className="card">
            <div className="section-head">
              <strong>{row.date}</strong>
              <button type="button" className="btn small danger" onClick={() => dispatch({ type: "DELETE_MOBILITY", today: row.date, id: row.sessionId })}>
                Delete
              </button>
            </div>
            <p className="muted">{row.sessionName}</p>
            <p>
              {row.seconds}s · {row.perSide ? `${row.sides} side${row.sides === 1 ? "" : "s"}` : row.sides === 1 ? "1 round" : `${row.sides} rounds`}
            </p>
          </article>
        ))}
        {history.length === 0 && <p className="empty">No holds logged for this stretch yet.</p>}
      </section>
    </div>
  );
}
