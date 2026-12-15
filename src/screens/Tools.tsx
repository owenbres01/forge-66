import { useEffect, useRef, useState } from "react";
import { tasksForDate, xpForDifficulty } from "../logic";
import { useApp } from "../store";

const FOCUS = 25 * 60;
const BREAK = 5 * 60;
const TIMER_KEY = "forge66-timer";

interface TimerSave {
  mode: "focus" | "break";
  endsAt: number;
  running: boolean;
}

export function Tools({ onWorkout, onMobility }: { onWorkout: () => void; onMobility: () => void }) {
  const { state, dispatch, today } = useApp();
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [left, setLeft] = useState(FOCUS);
  const [running, setRunning] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [offer, setOffer] = useState(false);
  const finished = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const raw = sessionStorage.getItem(TIMER_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as TimerSave;
      setMode(saved.mode);
      setRunning(saved.running);
      setEndsAt(saved.endsAt);
      setLeft(Math.max(0, Math.ceil((saved.endsAt - Date.now()) / 1000)));
    } catch {
      sessionStorage.removeItem(TIMER_KEY);
    }
  }, []);

  useEffect(() => {
    finished.current = false;
  }, [endsAt]);

  useEffect(() => {
    if (!running || endsAt === null) return;
    const tick = () => {
      const remain = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(remain);
      if (remain > 0 || finished.current) return;
      finished.current = true;
      setRunning(false);
      sessionStorage.removeItem(TIMER_KEY);
      if (mode === "focus") {
        dispatch({ type: "FOCUS_DONE", today });
        const mind = tasksForDate(stateRef.current, today).find((row) => row.habit.category === "mind" && row.task.status === "todo");
        setOffer(Boolean(mind));
        setMode("break");
        setLeft(BREAK);
      } else {
        setMode("focus");
        setLeft(FOCUS);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, endsAt, mode, dispatch, today]);

  const start = () => {
    const nextEnds = Date.now() + left * 1000;
    setEndsAt(nextEnds);
    setRunning(true);
    sessionStorage.setItem(TIMER_KEY, JSON.stringify({ mode, endsAt: nextEnds, running: true } satisfies TimerSave));
  };
  const pause = () => {
    setRunning(false);
    sessionStorage.removeItem(TIMER_KEY);
  };
  const reset = () => {
    setRunning(false);
    setEndsAt(null);
    setLeft(mode === "focus" ? FOCUS : BREAK);
    sessionStorage.removeItem(TIMER_KEY);
  };

  const mind = tasksForDate(state, today).find((row) => row.habit.category === "mind" && row.task.status === "todo");
  const minutes = String(Math.floor(left / 60)).padStart(2, "0");
  const seconds = String(left % 60).padStart(2, "0");
  const focusToday = state.focusDate === today ? state.focusCount : 0;

  return (
    <div className="screen">
      <header className="page-head">
        <p className="kicker">Mini tools</p>
        <h1>Tools</h1>
      </header>
      <section className="card timer-card">
        <div className="seg">
          <button type="button" className={mode === "focus" ? "on" : ""} onClick={() => { setMode("focus"); setRunning(false); setLeft(FOCUS); }}>
            Focus
          </button>
          <button type="button" className={mode === "break" ? "on" : ""} onClick={() => { setMode("break"); setRunning(false); setLeft(BREAK); }}>
            Break
          </button>
        </div>
        <p className="timer num" data-testid="timer">
          {minutes}:{seconds}
        </p>
        <p className="muted">{focusToday} focus block{focusToday === 1 ? "" : "s"} today</p>
        <div className="row-actions">
          {running ? (
            <button type="button" className="btn" onClick={pause}>
              Pause
            </button>
          ) : (
            <button type="button" className="btn" onClick={start}>
              Start
            </button>
          )}
          <button type="button" className="btn ghost" onClick={reset}>
            Reset
          </button>
        </div>
        {offer && mind && (
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              dispatch({ type: "COMPLETE", today, habitId: mind.habit.id });
              setOffer(false);
            }}
          >
            Count this block toward {mind.habit.name} · +{xpForDifficulty(mind.habit.difficulty)} XP
          </button>
        )}
      </section>
      <section className="card">
        <h2>Workout logger</h2>
        <p className="muted">Add exercises, log weight and reps, and let the session finish today's training quest.</p>
        <button type="button" className="btn" data-testid="open-workout" onClick={onWorkout}>
          Open logger
        </button>
      </section>
      <section className="card">
        <h2>Mobility</h2>
        <p className="muted">Pick stretches, hold them on a timer, and finish today's mobility quest.</p>
        <button type="button" className="btn" data-testid="open-mobility" onClick={onMobility}>
          Open mobility
        </button>
      </section>
    </div>
  );
}
