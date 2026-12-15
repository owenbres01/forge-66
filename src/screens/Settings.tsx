import { useEffect, useRef, useState } from "react";
import { ARCHETYPE_CARDS } from "../data";
import { uid, weekdayName } from "../dates";
import { difficultyLabel, frequencyLabel, initialState } from "../logic";
import { clearMedia } from "../media";
import { clearState, makeBackup, readBackup } from "../storage";
import { useApp } from "../store";
import type { Difficulty, Frequency, Habit, HabitCategory, Unit } from "../types";

const ICONS = ["🔥", "💪", "🥩", "💧", "🌙", "👟", "🥗", "🧘", "📖", "⚡", "🪝", "🦵", "⭐", "❤️"];
const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "elite"];
const CATEGORIES: HabitCategory[] = ["workout", "conditioning", "nutrition", "recovery", "mind"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

interface BeforeInstall extends Event {
  prompt: () => Promise<void>;
}

export function Settings({ onFuel, onTransform }: { onFuel: () => void; onTransform: () => void }) {
  const { state, dispatch, media, setMedia, today } = useApp();
  const program = state.program;
  const profile = state.profile;
  const fileRef = useRef<HTMLInputElement>(null);
  const [install, setInstall] = useState<BeforeInstall | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<Habit | "new" | null>(null);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; go: () => void }>(null);
  const hard = Boolean(program?.hardMode);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstall(event as BeforeInstall);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!program || !profile) return null;

  const ask = (title: string, body: string, go: () => void) => setConfirm({ title, body, go });

  return (
    <div className="screen">
      <header className="page-head">
        <p className="kicker">Owen · gluten-free</p>
        <h1>Settings</h1>
      </header>

      <section className="card">
        <div className="section-head">
          <h2>Hard mode</h2>
          <span className="pill">{program.hardSkipAvailable ? "Skip day ready" : "Skip day used"}</span>
        </div>
        <p className="muted">Miss a day and the program returns to Day 1. Skipping a quest costs XP. Habits stay locked. One skip day is allowed.</p>
        <button
          type="button"
          className={hard ? "btn danger" : "btn"}
          onClick={() =>
            ask(hard ? "Leave hard mode?" : "Turn on hard mode?", hard ? "You can edit quests again." : "The next missed day, after your one skip, restarts at Day 1.", () =>
              dispatch({ type: "SET_HARD", today, on: !hard }),
            )
          }
        >
          {hard ? "Turn hard mode off" : "Turn hard mode on"}
        </button>
      </section>

      <section className="card">
        <h2>Weight unit</h2>
        <div className="seg">
          {(["lb", "kg"] as Unit[]).map((unit) => (
            <button key={unit} type="button" className={profile.unit === unit ? "on" : ""} onClick={() => dispatch({ type: "SET_UNIT", today, unit })}>
              {unit}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Physique</h2>
        <p className="muted">Changing the target rebuilds the quest list and starts Day 1. Level, workouts, and photos stay.</p>
        <div className="stack tight">
          {ARCHETYPE_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              className={profile.archetype === card.id ? "choice on" : "choice"}
              disabled={hard || profile.archetype === card.id}
              onClick={() =>
                ask(`Train for ${card.title}?`, "This starts a new 66-day cycle with a new quest list.", () =>
                  dispatch({ type: "RESTART", today, reason: "archetype-change", regenerate: true, archetype: card.id }),
                )
              }
            >
              <strong>{card.title}</strong>
              <span>{card.kicker}</span>
            </button>
          ))}
        </div>
        {hard && <p className="muted">Hard mode locks the physique until you turn it off.</p>}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>Quests</h2>
          <button type="button" className="btn small" disabled={hard} onClick={() => setEditing("new")}>
            Add
          </button>
        </div>
        {hard && <p className="lock-note">Hard mode: the program can't be edited.</p>}
        <div className="stack tight">
          {state.habits.map((habit) => (
            <div key={habit.id} className="link-row static">
              <div>
                <strong>
                  {habit.icon} {habit.name}
                </strong>
                <small>
                  {frequencyLabel(habit.frequency)} · {difficultyLabel(habit.difficulty)}
                </small>
              </div>
              <div className="row-actions">
                <button type="button" className="btn small ghost" disabled={hard} onClick={() => setEditing(habit)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn small danger"
                  disabled={hard}
                  onClick={() => ask(`Delete ${habit.name}?`, "Past check-ins stay in the calendar.", () => dispatch({ type: "DELETE_HABIT", today, id: habit.id }))}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Guides</h2>
        <div className="row-actions">
          <button type="button" className="btn ghost" onClick={onTransform}>
            Transformation
          </button>
          <button type="button" className="btn ghost" onClick={onFuel}>
            Fuel guide
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="muted">The program is stored on this device. Photos live in the browser database. Export a file to move phones or keep a copy. There is no account.</p>
        <div className="row-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              const blob = new Blob([JSON.stringify(makeBackup(state, media))], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `forge66-${today}.json`;
              link.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export JSON
          </button>
          <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
            Import JSON
          </button>
        </div>
        <input
          ref={fileRef}
          hidden
          type="file"
          accept="application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            void file.text().then((text) => {
              try {
                const backup = readBackup(JSON.parse(text) as unknown);
                if (!backup) {
                  setMessage("That file isn't a Forge 66 backup.");
                  return;
                }
                dispatch({ type: "IMPORT", today, state: backup.state });
                if (backup.media?.stages) setMedia({ stages: backup.media.stages, avatar: backup.media.avatar, background: backup.media.background });
                dispatch({ type: "TICK", today });
                setMessage("Backup restored on this device.");
              } catch {
                setMessage("Couldn't read that file.");
              }
            });
          }}
        />
        {message && <p className="muted">{message}</p>}
      </section>

      <section className="card">
        <h2>Cycle</h2>
        <button
          type="button"
          className="btn ghost"
          onClick={() =>
            ask("Start a new 66-day cycle?", "Day returns to 1 and the streak clears. Level, workouts, and photos stay. Quests stay as they are.", () =>
              dispatch({ type: "RESTART", today, reason: program.status === "completed" ? "completed" : "restart" }),
            )
          }
        >
          Restart program
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={() =>
            ask("Erase this device?", "This deletes the program, journal, workouts, and photos on this phone. Export a backup first if you want one.", () => {
              clearState();
              void clearMedia();
              setMedia({ stages: {} });
              dispatch({ type: "IMPORT", today, state: initialState() });
            })
          }
        >
          Erase this device
        </button>
      </section>

      <section className="card" id="install">
        <h2>Add to your home screen</h2>
        {install && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              void install.prompt();
              setInstall(null);
            }}
          >
            Install app
          </button>
        )}
        <p>
          <strong>iPhone:</strong> open this page in Safari, tap Share, then Add to Home Screen.
        </p>
        <p>
          <strong>Android:</strong> open in Chrome, tap the menu, then Install app or Add to Home screen.
        </p>
        <p className="muted">Once installed, Forge 66 opens full screen and keeps working offline.</p>
      </section>

      {editing && <HabitEditor habit={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {confirm && (
        <div className="modal-back" role="presentation" onClick={() => setConfirm(null)}>
          <div className="modal" role="dialog" aria-label={confirm.title} onClick={(event) => event.stopPropagation()}>
            <h2>{confirm.title}</h2>
            <p>{confirm.body}</p>
            <div className="row-actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  confirm.go();
                  setConfirm(null);
                }}
              >
                Confirm
              </button>
              <button type="button" className="btn ghost" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HabitEditor({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const { dispatch, today } = useApp();
  const [name, setName] = useState(habit?.name ?? "");
  const [detail, setDetail] = useState(habit?.detail ?? "");
  const [icon, setIcon] = useState(habit?.icon ?? "⭐");
  const [difficulty, setDifficulty] = useState<Difficulty>(habit?.difficulty ?? "medium");
  const [category, setCategory] = useState<HabitCategory>(habit?.category ?? "workout");
  const [workout, setWorkout] = useState(habit?.workout ?? true);
  const [kind, setKind] = useState<Frequency["kind"]>(habit?.frequency.kind ?? "daily");
  const [days, setDays] = useState<number[]>(habit?.frequency.kind === "weekdays" ? habit.frequency.days : [1, 3, 5]);
  const [times, setTimes] = useState(habit?.frequency.kind === "weekly" ? habit.frequency.times : 3);
  const [lifts, setLifts] = useState(habit?.focusLifts.join(", ") ?? "");
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!name.trim()) {
      setError("Name the quest.");
      return;
    }
    if (kind === "weekdays" && days.length === 0) {
      setError("Pick at least one day.");
      return;
    }
    const frequency: Frequency = kind === "daily" ? { kind: "daily" } : kind === "weekly" ? { kind: "weekly", times } : { kind: "weekdays", days };
    const next: Habit = {
      id: habit?.id ?? uid(),
      name: name.trim(),
      detail: detail.trim(),
      icon,
      difficulty,
      category,
      workout: category === "workout" || category === "conditioning" ? workout : false,
      frequency,
      focusLifts: lifts.split(",").map((item) => item.trim()).filter(Boolean),
      createdAt: habit?.createdAt ?? new Date().toISOString(),
    };
    dispatch(habit ? { type: "UPDATE_HABIT", today, habit: next } : { type: "ADD_HABIT", today, habit: next });
    onClose();
  };

  return (
    <div className="sheet-back" role="presentation" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Quest" onClick={(event) => event.stopPropagation()}>
        <div className="sheet-head">
          <h2>{habit ? "Edit quest" : "New quest"}</h2>
          <button type="button" className="btn small ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="stack">
          <input aria-label="Quest name" placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
          <textarea aria-label="Quest detail" rows={3} placeholder="What done looks like" value={detail} onChange={(event) => setDetail(event.target.value)} />
          <div className="day-row wrap">
            {ICONS.map((item) => (
              <button key={item} type="button" className={icon === item ? "chip on" : "chip"} onClick={() => setIcon(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="seg">
            {DIFFICULTIES.map((item) => (
              <button key={item} type="button" className={difficulty === item ? "on" : ""} onClick={() => setDifficulty(item)}>
                {difficultyLabel(item)}
              </button>
            ))}
          </div>
          <div className="seg">
            {CATEGORIES.map((item) => (
              <button key={item} type="button" className={category === item ? "on" : ""} onClick={() => setCategory(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="seg">
            {(["daily", "weekdays", "weekly"] as const).map((item) => (
              <button key={item} type="button" className={kind === item ? "on" : ""} onClick={() => setKind(item)}>
                {item === "weekly" ? "Per week" : item === "weekdays" ? "Days" : "Daily"}
              </button>
            ))}
          </div>
          {kind === "weekdays" && (
            <div className="day-row">
              {DAY_ORDER.map((day) => (
                <button key={day} type="button" className={days.includes(day) ? "chip on" : "chip"} onClick={() => setDays((current) => (current.includes(day) ? current.filter((value) => value !== day) : [...current, day]))}>
                  {weekdayName(day)}
                </button>
              ))}
            </div>
          )}
          {kind === "weekly" && (
            <div className="seg">
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <button key={count} type="button" className={times === count ? "on" : ""} onClick={() => setTimes(count)}>
                  {count}×
                </button>
              ))}
            </div>
          )}
          {(category === "workout" || category === "conditioning") && (
            <label className="checkline">
              <input type="checkbox" checked={workout} onChange={(event) => setWorkout(event.target.checked)} />
              Logging a workout can complete this
            </label>
          )}
          <input aria-label="Focus lifts" placeholder="Focus lifts, comma separated" value={lifts} onChange={(event) => setLifts(event.target.value)} />
          {error && <p className="error">{error}</p>}
          <button type="button" className="btn" onClick={save}>
            Save quest
          </button>
        </div>
      </div>
    </div>
  );
}
