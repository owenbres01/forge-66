import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import {
  buildMobilityPlan,
  convertWeight,
  currentStage,
  exerciseHistory,
  initialState,
  isDue,
  levelForXp,
  migrateState,
  reduce,
  stretchHistory,
  xpForDifficulty,
  xpForLevel,
} from "./logic";
import { readBackup } from "./storage";
import type { AppState, Goal, Habit, MobilitySession, WorkoutSession } from "./types";

const today = "2026-12-15";

function start(day = today, goals: Goal[] = ["strength"]) {
  return reduce(initialState(), {
    type: "ONBOARD",
    today: day,
    profile: {
      goals,
      archetype: "goku",
      workoutDays: [1, 3, 5],
      sessionMinutes: 45,
      baseline: [],
    },
  });
}

function habit(state: ReturnType<typeof start>, name: string): Habit {
  const found = state.habits.find((item) => item.name === name);
  if (!found) throw new Error(`missing ${name}`);
  return found;
}

describe("program", () => {
  it("builds a gluten-free Goku split", () => {
    const state = start();
    const push = habit(state, "Gravity Chamber Push");
    expect(push.frequency).toEqual({ kind: "weekdays", days: [1] });
    expect(push.workout).toBe(true);
    expect(state.habits.some((item) => /gluten-free/i.test(item.detail))).toBe(true);
    expect(habit(state, "Power-Up Protein").detail.toLowerCase()).toContain("rice");
    expect(state.habits.some((item) => item.name === "Read 10 Pages")).toBe(true);
    expect(state.profile?.glutenFree).toBe(true);
  });

  it("keeps a runner on gluten-free fuel", () => {
    const state = reduce(initialState(), {
      type: "ONBOARD",
      today,
      profile: {
        goals: ["endurance"],
        archetype: "runner",
        workoutDays: [1, 3, 5, 6],
        sessionMinutes: 40,
        baseline: [],
      },
    });
    expect(state.habits.some((item) => item.name === "Long Run")).toBe(true);
    expect(habit(state, "Clean Fuel").detail.toLowerCase()).toContain("gluten-free");
  });
});

describe("streak and xp", () => {
  it("counts a day after two quests and only once", () => {
    let state = start();
    const protein = habit(state, "Power-Up Protein");
    const water = habit(state, "Hydration");
    const sleep = habit(state, "Deep Recovery");
    state = reduce(state, { type: "COMPLETE", today, habitId: protein.id });
    expect(state.streak).toBe(0);
    expect(state.xp).toBe(20);
    state = reduce(state, { type: "COMPLETE", today, habitId: water.id });
    expect(state.streak).toBe(1);
    expect(state.bestStreak).toBe(1);
    expect(state.xp).toBe(30);
    state = reduce(state, { type: "COMPLETE", today, habitId: sleep.id });
    expect(state.streak).toBe(1);
    expect(state.xp).toBe(50);
    state = reduce(state, { type: "UNDO", today, habitId: water.id });
    expect(state.streak).toBe(1);
    state = reduce(state, { type: "UNDO", today, habitId: sleep.id });
    expect(state.streak).toBe(0);
    expect(state.bestStreak).toBe(1);
    expect(state.xp).toBe(20);
  });

  it("charges an XP penalty for a hard-mode skip and restores it on undo", () => {
    let state = start();
    state = reduce(state, { type: "SET_HARD", today, on: true });
    state = { ...state, xp: 3 };
    const protein = habit(state, "Power-Up Protein");
    state = reduce(state, { type: "SKIP", today, habitId: protein.id });
    expect(state.xp).toBe(0);
    expect(state.days[today].tasks[protein.id].xpDelta).toBe(-3);
    expect(state.streak).toBe(0);
    state = reduce(state, { type: "UNDO", today, habitId: protein.id });
    expect(state.xp).toBe(3);
    expect(state.days[today].tasks[protein.id].status).toBe("todo");
  });

  it("locks habit edits in hard mode", () => {
    let state = start();
    state = reduce(state, { type: "SET_HARD", today, on: true });
    const extra: Habit = { ...habit(state, "Hydration"), id: "extra", name: "Extra" };
    const count = state.habits.length;
    state = reduce(state, { type: "ADD_HABIT", today, habit: extra });
    state = reduce(state, { type: "DELETE_HABIT", today, id: habit(state, "Hydration").id });
    expect(state.habits).toHaveLength(count);
  });

  it("levels up at the XP thresholds", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(40);
    expect(xpForLevel(4)).toBe(240);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(39)).toBe(1);
    expect(levelForXp(40)).toBe(2);
    expect(levelForXp(240)).toBe(4);
    let state = start();
    for (const name of ["Hydration", "Mobility"]) {
      state = reduce(state, { type: "COMPLETE", today, habitId: habit(state, name).id });
    }
    state = reduce(state, { type: "COMPLETE", today, habitId: habit(state, "Power-Up Protein").id });
    expect(state.xp).toBe(40);
    expect(levelForXp(state.xp)).toBe(2);
    expect(state.pendingCelebration?.kind).toBe("level");
    expect(state.pendingCelebration?.level).toBe(2);
  });
});

describe("hard mode days", () => {
  it("spends the one skip day, then resets to day 1", () => {
    let state = start("2026-12-13");
    state = reduce(state, { type: "SET_HARD", today: "2026-12-13", on: true });
    state = {
      ...state,
      streak: 4,
      program: { ...state.program!, startDate: "2026-12-13", lastResolvedDate: "2026-12-12", hardMode: true, hardSkipAvailable: true },
      days: {},
    };
    state = reduce(state, { type: "TICK", today: "2026-12-14" });
    expect(state.program?.startDate).toBe("2026-12-13");
    expect(state.program?.hardSkipAvailable).toBe(false);
    expect(state.streak).toBe(4);
    expect(state.notice?.title).toMatch(/skip day/i);

    state = reduce(state, { type: "TICK", today: "2026-12-15" });
    expect(state.program?.startDate).toBe("2026-12-15");
    expect(state.program?.hardMode).toBe(true);
    expect(state.streak).toBe(0);
    expect(state.notice?.title).toMatch(/reset/i);
  });

  it("breaks a streak without resetting the program when hard mode is off", () => {
    let state = start("2026-12-13");
    state = {
      ...state,
      streak: 3,
      program: { ...state.program!, startDate: "2026-12-13", lastResolvedDate: "2026-12-12" },
      days: {},
    };
    state = reduce(state, { type: "TICK", today: "2026-12-15" });
    expect(state.program?.startDate).toBe("2026-12-13");
    expect(state.streak).toBe(0);
    expect(state.program?.status).toBe("active");
  });
});

describe("stages", () => {
  it("unlocks forms from level, streak, or day, and saves the last form for day 66", () => {
    const dayOne = start();
    expect(currentStage(dayOne, today).name).toBe("Base Form");
    expect(currentStage({ ...dayOne, xp: 240 }, today).name).toBe("Super Saiyan");
    expect(currentStage({ ...dayOne, streak: 7 }, today).name).toBe("Super Saiyan");
    expect(currentStage({ ...dayOne, xp: 50000 }, today).name).toBe("Super Saiyan God");

    const later = {
      ...dayOne,
      program: { ...dayOne.program!, startDate: addDays(today, -7) },
    };
    expect(currentStage(later, today).name).toBe("Super Saiyan");

    const finaleStart = addDays(today, -65);
    let finale = start(finaleStart);
    finale = reduce(finale, { type: "TICK", today });
    expect(currentStage(finale, today).name).toBe("Ultra Instinct");
    expect(finale.pendingCelebration?.stageId).toBe("goku-ui");
  });
});

describe("workouts", () => {
  it("hides a weekly quest after the quota and spots a heavier top set", () => {
    let state = start();
    const read = habit(state, "Read 10 Pages");
    for (const date of ["2026-12-15", "2026-12-16", "2026-12-17"]) {
      state = reduce(state, { type: "COMPLETE", today: date, habitId: read.id });
    }
    expect(isDue(read, "2026-12-18", state.days, state.program!.startDate)).toBe(false);

    const make = (id: string, weight: number, at: string): WorkoutSession => ({
      id,
      date: today,
      name: "Push",
      unit: "lb",
      finishedAt: at,
      pr: false,
      exercises: [
        {
          exerciseId: "bench-press",
          name: "Bench Press",
          sets: [{ id: `${id}-set`, weight, reps: 5, done: true }],
        },
      ],
    });
    state = reduce(state, { type: "FINISH_WORKOUT", today, session: make("a", 135, "2026-12-15T10:00:00.000Z") });
    state = reduce(state, { type: "FINISH_WORKOUT", today, session: make("b", 145, "2026-12-15T11:00:00.000Z") });
    state = reduce(state, { type: "FINISH_WORKOUT", today, session: make("c", 145, "2026-12-15T12:00:00.000Z") });
    expect(state.workouts.map((item) => item.pr)).toEqual([true, true, false]);
    const history = exerciseHistory(state.workouts, "bench-press", "lb");
    expect(history.map((item) => item.topWeight)).toEqual([135, 145, 145]);
    expect(convertWeight(100, "kg", "lb")).toBeGreaterThan(220);
    expect(convertWeight(220, "lb", "kg")).toBeGreaterThan(99);
  });
});

function legacyBackup(state: AppState): unknown {
  const copy = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
  copy.version = 1;
  delete copy.stretches;
  delete copy.mobilitySessions;
  delete copy.routines;
  delete copy.mobilityRestSeconds;
  return copy;
}

describe("mobility", () => {
  it("keeps a version 1 backup and seeds the stretch library", () => {
    const current = start();
    current.workouts.push({
      id: "keep-me",
      date: today,
      name: "Push",
      unit: "lb",
      finishedAt: "2026-12-15T10:00:00.000Z",
      pr: false,
      exercises: [],
    });
    const legacy = legacyBackup(current);
    const backup = readBackup({
      kind: "forge66-backup",
      exportedAt: "2026-12-15T12:00:00.000Z",
      state: legacy,
      media: { stages: {} },
    });
    expect(backup?.state.version).toBe(2);
    expect(backup?.state.xp).toBe(current.xp);
    expect(backup?.state.habits.map((habit) => habit.id)).toEqual(current.habits.map((habit) => habit.id));
    expect(backup?.state.workouts.map((session) => session.id)).toEqual(["keep-me"]);
    expect(backup?.state.exercises.map((exercise) => exercise.id)).toEqual(current.exercises.map((exercise) => exercise.id));
    expect(backup?.state.stretches.map((stretch) => stretch.name)).toEqual(
      expect.arrayContaining(["Cat-Cow", "World's Greatest Stretch", "Figure-4 / Pigeon", "Couch Stretch", "Ankle Rocks"]),
    );
    expect(backup?.state.routines.map((routine) => routine.name)).toEqual(["Morning 10-min Mobility", "Hips & Lower Back", "Upper Body & Posture"]);
    expect(backup?.state.mobilitySessions).toEqual([]);
    expect(backup?.state.mobilityRestSeconds).toBe(8);
    expect(backup?.media).toEqual({ stages: {} });
  });

  it("does not overwrite a custom library or an edited routine", () => {
    let state = start();
    state = reduce(state, {
      type: "ADD_STRETCH",
      today,
      stretch: {
        id: "wall-angels",
        name: "Wall Angels",
        area: "Shoulders",
        cue: "Stand against a wall and slide your arms up and down.",
        defaultSeconds: 30,
        perSide: false,
      },
    });
    state = reduce(state, {
      type: "ADD_STRETCH",
      today,
      stretch: {
        id: "wall-angels-2",
        name: "wall angels",
        area: "Shoulders",
        cue: "Duplicate.",
        defaultSeconds: 20,
        perSide: false,
      },
    });
    const morning = state.routines[0];
    state = reduce(state, {
      type: "UPDATE_ROUTINE",
      today,
      routine: { ...morning, name: "Short morning", stretches: morning.stretches.slice(0, 2) },
    });
    const migrated = migrateState(state);
    expect(state.stretches.filter((stretch) => stretch.name === "Wall Angels")).toHaveLength(1);
    expect(migrated?.stretches.map((stretch) => stretch.id)).toEqual(state.stretches.map((stretch) => stretch.id));
    expect(migrated?.routines[0].name).toBe("Short morning");
    expect(migrated?.routines[0].stretches).toHaveLength(2);
    expect(migrated?.workouts).toEqual(state.workouts);
  });

  it("completes today's mobility quest once and grants its XP", () => {
    let state = start();
    const mobility = habit(state, "Mobility");
    const xp = xpForDifficulty(mobility.difficulty);
    const session = (id: string): MobilitySession => ({
      id,
      date: today,
      name: "Morning 10-min Mobility",
      finishedAt: `2026-12-15T10:0${id === "first" ? "0" : "5"}:00.000Z`,
      habitId: mobility.id,
      stretches: [{ stretchId: "cat-cow", name: "Cat-Cow", seconds: 40, sides: 1, perSide: false }],
    });
    state = reduce(state, { type: "FINISH_MOBILITY", today, habitId: mobility.id, session: session("first") });
    expect(state.days[today].tasks[mobility.id].status).toBe("done");
    expect(state.xp).toBe(xp);
    state = reduce(state, { type: "FINISH_MOBILITY", today, habitId: mobility.id, session: session("second") });
    expect(state.xp).toBe(xp);
    expect(state.mobilitySessions).toHaveLength(2);
    const history = stretchHistory(state.mobilitySessions, "cat-cow");
    expect(history.map((row) => row.sessionId)).toEqual(["first", "second"]);
    expect(history[0]).toMatchObject({ seconds: 40, sides: 1, perSide: false });
  });

  it("logs a session without XP when no mobility quest is due", () => {
    let state = start();
    const mobility = habit(state, "Mobility");
    state = reduce(state, { type: "COMPLETE", today, habitId: mobility.id });
    const xp = state.xp;
    state = reduce(state, {
      type: "FINISH_MOBILITY",
      today,
      session: {
        id: "later",
        date: today,
        name: "Extra",
        finishedAt: "2026-12-15T18:00:00.000Z",
        stretches: [{ stretchId: "couch", name: "Couch Stretch", seconds: 40, sides: 2, perSide: true }],
      },
    });
    expect(state.xp).toBe(xp);
    expect(state.mobilitySessions).toHaveLength(1);
    expect(stretchHistory(state.mobilitySessions, "couch")[0]).toMatchObject({ seconds: 40, sides: 2, perSide: true });
  });

  it("builds a per-side countdown with a switch prompt and a trailing rest only between stretches", () => {
    const plan = buildMobilityPlan(
      [
        {
          stretchId: "worlds-greatest",
          name: "World's Greatest Stretch",
          cue: "Lunge and rotate.",
          seconds: 30,
          sides: 2,
          perSide: true,
        },
        {
          stretchId: "cat-cow",
          name: "Cat-Cow",
          cue: "Round and arch.",
          seconds: 40,
          sides: 1,
          perSide: false,
        },
      ],
      8,
    );
    expect(plan.map((step) => step.kind)).toEqual(["hold", "switch", "hold", "rest", "hold"]);
    expect(plan[1].label).toBe("Switch sides");
    expect(plan[1].seconds).toBe(4);
    expect(plan[0]).toMatchObject({ label: "Side 1", seconds: 30 });
    expect(plan[2]).toMatchObject({ label: "Side 2", seconds: 30 });
    expect(plan[3]).toMatchObject({ label: "Next stretch", seconds: 8, name: "Cat-Cow" });
    expect(plan[4]).toMatchObject({ kind: "hold", label: "Hold", seconds: 40 });
  });
});
