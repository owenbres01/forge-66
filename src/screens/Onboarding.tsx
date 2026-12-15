import { useMemo, useState } from "react";
import { ARCHETYPE_CARDS, BASELINES, GOALS, SESSION_CHOICES } from "../data";
import { weekdayName } from "../dates";
import { difficultyLabel, frequencyLabel, generateHabits } from "../logic";
import { useApp } from "../store";
import type { Archetype, Goal, Unit } from "../types";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function Onboarding() {
  const { dispatch, today } = useApp();
  const [step, setStep] = useState(0);
  const [goals, setGoals] = useState<Goal[]>(["strength"]);
  const [archetype, setArchetype] = useState<Archetype>("goku");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [minutes, setMinutes] = useState(45);
  const [baseline, setBaseline] = useState<string[]>([]);
  const [unit, setUnit] = useState<Unit>("lb");

  const preview = useMemo(
    () =>
      generateHabits({
        name: "Owen",
        glutenFree: true,
        unit,
        goals,
        archetype,
        workoutDays: days,
        sessionMinutes: minutes,
        baseline,
      }),
    [goals, archetype, days, minutes, baseline, unit],
  );

  const toggleGoal = (goal: Goal) => {
    setGoals((current) => (current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal]));
  };
  const toggleDay = (day: number) => {
    setDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day]));
  };
  const toggleBase = (id: string) => {
    setBaseline((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const canNext = (step === 0 && goals.length > 0) || (step === 2 && days.length > 0) || step === 1;

  return (
    <div className="onboard" data-testid="onboarding">
      <p className="kicker">Forge 66 · for Owen</p>
      <div className="dots" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <i key={index} className={index === step ? "on" : ""} />
        ))}
      </div>
      {step === 0 && (
        <section>
          <h1>What are these 66 days for?</h1>
          <p className="lede">Pick any mix. The starter program leans into training, steps, sleep, and gluten-free meals.</p>
          <div className="stack">
            {GOALS.map((goal) => (
              <button key={goal.id} type="button" className={goals.includes(goal.id) ? "choice on" : "choice"} data-testid={`goal-${goal.id}`} onClick={() => toggleGoal(goal.id)}>
                <strong>{goal.title}</strong>
                <span>{goal.detail}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {step === 1 && (
        <section>
          <h1>Which physique are you building?</h1>
          <p className="lede">Goku is the flagship: shoulders, chest, arms, a V-taper, and lean abs. Nutrition stays gluten-free either way.</p>
          <div className="stack">
            {ARCHETYPE_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                className={`choice ${card.flagship ? "flagship" : ""} ${archetype === card.id ? "on" : ""}`}
                data-testid={`archetype-${card.id}`}
                onClick={() => setArchetype(card.id)}
              >
                <div className="choice-top">
                  <strong>{card.title}</strong>
                  {card.flagship && <em>Flagship</em>}
                </div>
                <span className="kicker">{card.kicker}</span>
                <ul>
                  {card.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        </section>
      )}
      {step === 2 && (
        <section>
          <h1>When can you train?</h1>
          <p className="lede">Quests land on these days. Protein, steps, water, sleep, and clean food stay daily.</p>
          <div className="day-row">
            {DAY_ORDER.map((day) => (
              <button key={day} type="button" className={days.includes(day) ? "chip on" : "chip"} data-testid={`day-${day}`} onClick={() => toggleDay(day)}>
                {weekdayName(day)}
              </button>
            ))}
          </div>
          <p className="label">Session length</p>
          <div className="seg">
            {SESSION_CHOICES.map((choice) => (
              <button key={choice} type="button" className={minutes === choice ? "on" : ""} onClick={() => setMinutes(choice)}>
                {choice}m
              </button>
            ))}
          </div>
          <p className="label">Weight unit</p>
          <div className="seg">
            {(["lb", "kg"] as Unit[]).map((choice) => (
              <button key={choice} type="button" className={unit === choice ? "on" : ""} onClick={() => setUnit(choice)}>
                {choice}
              </button>
            ))}
          </div>
          <p className="label">Already easy for you</p>
          <div className="stack">
            {BASELINES.map((item) => (
              <button key={item.id} type="button" className={baseline.includes(item.id) ? "choice on" : "choice"} data-testid={`baseline-${item.id}`} onClick={() => toggleBase(item.id)}>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {step === 3 && (
        <section>
          <h1>Your first cycle</h1>
          <p className="lede">A day counts once two quests are done. Hard mode can wait in Settings. Meals stay gluten-free: rice, potatoes, meat, eggs, fish, fruit.</p>
          <ul className="preview">
            {preview.map((item) => (
              <li key={item.id}>
                <span>{item.icon}</span>
                <div>
                  <strong>{item.name}</strong>
                  <small>
                    {frequencyLabel(item.frequency)} · {difficultyLabel(item.difficulty)}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="onboard-actions">
        {step > 0 && (
          <button type="button" className="btn ghost" onClick={() => setStep((value) => value - 1)}>
            Back
          </button>
        )}
        {step < 3 ? (
          <button type="button" className="btn" data-testid="onboard-next" disabled={!canNext} onClick={() => setStep((value) => value + 1)}>
            Next
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            data-testid="start-program"
            onClick={() =>
              dispatch({
                type: "ONBOARD",
                today,
                profile: { goals, archetype, workoutDays: days, sessionMinutes: minutes, baseline, unit },
              })
            }
          >
            Start day 1
          </button>
        )}
      </div>
    </div>
  );
}
