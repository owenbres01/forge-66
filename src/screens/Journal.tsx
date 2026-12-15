import { useEffect, useState } from "react";
import { MOODS } from "../data";
import { formatPretty } from "../dates";
import { useApp } from "../store";

export function Journal() {
  const { state, dispatch, today } = useApp();
  const existing = state.days[today];
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5 | undefined>(existing?.mood);
  const [text, setText] = useState(existing?.journal ?? "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setMood(state.days[today]?.mood);
    setText(state.days[today]?.journal ?? "");
    setSaved(false);
  }, [today]);

  const entries = Object.values(state.days)
    .filter((day) => day.date !== today && (day.mood || day.journal))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="screen">
      <header className="page-head">
        <p className="kicker">{formatPretty(today)}</p>
        <h1>Journal</h1>
      </header>
      <section className="card">
        <p className="label">Mood</p>
        <div className="mood-row">
          {MOODS.map((item) => (
            <button key={item.value} type="button" className={mood === item.value ? "mood on" : "mood"} onClick={() => setMood(item.value)}>
              <span>{item.glyph}</span>
              {item.label}
            </button>
          ))}
        </div>
        <label className="label" htmlFor="journal-entry">
          Today
        </label>
        <textarea id="journal-entry" rows={6} maxLength={2000} value={text} placeholder="What moved, what didn't, what you'll repeat." onChange={(event) => setText(event.target.value)} />
        <button
          type="button"
          className="btn"
          onClick={() => {
            dispatch({ type: "JOURNAL", today, mood, text });
            setSaved(true);
          }}
        >
          Save entry
        </button>
        {saved && <p className="muted">Saved on this device.</p>}
      </section>
      <section className="stack">
        {entries.map((day) => {
          const moodLabel = MOODS.find((item) => item.value === day.mood);
          return (
            <article key={day.date} className="card journal-card">
              <div className="section-head">
                <strong>{formatPretty(day.date)}</strong>
                {moodLabel && <span className="pill">{moodLabel.label}</span>}
              </div>
              {day.journal && <p>{day.journal}</p>}
            </article>
          );
        })}
      </section>
    </div>
  );
}
