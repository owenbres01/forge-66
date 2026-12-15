import { weekday, weekdayName } from "../dates";
import { achievementList, completionStats, cycleDates, doneCount, habitReport } from "../logic";
import { useApp } from "../store";
import type { DayRecord } from "../types";

export function Stats({ onTransform }: { onTransform: () => void }) {
  const { state, today } = useApp();
  const program = state.program;
  if (!program) return null;
  const stats = completionStats(state, today);
  const dates = cycleDates(program.startDate);
  const lead = (weekday(dates[0]) + 6) % 7;
  const cells: (string | null)[] = [...Array.from({ length: lead }, () => null), ...dates];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="screen">
      <header className="page-head">
        <p className="kicker">Cycle {program.cycle}</p>
        <h1>Stats</h1>
      </header>
      <div className="stat-grid">
        <Stat label="Completion" value={`${Math.round(stats.rate * 100)}%`} />
        <Stat label="Streak" value={`${state.streak}`} />
        <Stat label="Best streak" value={`${state.bestStreak}`} />
        <Stat label="Days held" value={`${stats.metDays}`} />
      </div>
      <section className="card">
        <div className="section-head">
          <h2>66 days</h2>
          <button type="button" className="btn small ghost" onClick={onTransform}>
            Transformation
          </button>
        </div>
        <div className="week-labels">
          {[1, 2, 3, 4, 5, 6, 0].map((day) => (
            <span key={day}>{weekdayName(day).slice(0, 1)}</span>
          ))}
        </div>
        <div className="heatmap">
          {cells.map((date, index) => (
            <div key={date ?? `pad-${index}`} className={`cell ${date ? tone(date, today, state.days[date]) : "pad"}`} title={date ?? ""} />
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Quests</h2>
        <div className="stack tight">
          {state.habits.map((habit) => {
            const report = habitReport(habit, state, today);
            return (
              <div key={habit.id} className="habit-stat">
                <div>
                  <strong>
                    {habit.icon} {habit.name}
                  </strong>
                  <small>
                    {report.done}/{report.slots || 0} · streak {report.streak} · best {report.best}
                  </small>
                </div>
                <div className="bar thin" aria-hidden="true">
                  <span style={{ width: `${Math.round(report.rate * 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="card">
        <h2>Achievements</h2>
        <div className="achieve-grid">
          {achievementList(state).map((item) => (
            <div key={item.id} className={item.unlockedAt ? "achieve on" : "achieve"}>
              <strong>{item.name}</strong>
              <span>{item.desc}</span>
            </div>
          ))}
        </div>
      </section>
      {state.archives.length > 0 && (
        <section className="card">
          <h2>Past cycles</h2>
          {state.archives.map((item) => (
            <p key={item.id} className="archive">
              Cycle {item.cycle} · {item.reason.replace("-", " ")} · {item.daysMet} days held · best {item.bestStreak}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong className="num">{value}</strong>
    </div>
  );
}

function tone(date: string, today: string, day: DayRecord | undefined): string {
  if (date > today) return "future";
  if (!day) return "empty";
  if (day.skipDayUsed) return "skip";
  const due = day.dueIds.length;
  const done = doneCount(day);
  if (day.missed || (due > 0 && done === 0 && date < today)) return "miss";
  if (due === 0) return "empty";
  const ratio = done / due;
  if (day.streakCounted || ratio >= 0.99) return "high";
  if (ratio >= 0.34) return "mid";
  if (done > 0) return "low";
  return "empty";
}
