import { ACHIEVEMENTS, QUOTES, SPLITS, STARTER_EXERCISES, STARTER_ROUTINES, STARTER_STRETCHES, TRAINING, stageCatalog } from "./data";
import { addDays, daysBetween, uid, weekDates, weekday, weekdayName, weekStart } from "./dates";
import type {
  AppState,
  Archetype,
  ArchiveReason,
  Celebration,
  DayRecord,
  Difficulty,
  Exercise,
  Frequency,
  Habit,
  MobilityRoutine,
  MobilitySession,
  MobilityStretchLog,
  Notice,
  Profile,
  StageDef,
  Stretch,
  TaskState,
  Unit,
  WorkoutSession,
  WorkoutSet,
} from "./types";

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 35,
  elite: 50,
};

const DIFFICULTY_ORDER: Difficulty[] = ["easy", "medium", "hard", "elite"];

export function xpForDifficulty(difficulty: Difficulty): number {
  return XP_BY_DIFFICULTY[difficulty];
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return 20 * (level - 1) * level;
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (level < 80 && xpForLevel(level + 1) <= xp) level += 1;
  return level;
}

export function levelProgress(xp: number): { level: number; into: number; need: number; pct: number } {
  const level = levelForXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const into = Math.max(0, xp - base);
  const need = Math.max(1, next - base);
  return { level, into, need, pct: Math.min(1, into / need) };
}

export function powerLabel(archetype: Archetype | undefined): string {
  return archetype === "goku" ? "Power level" : "XP";
}

export function stagesFor(archetype: Archetype): StageDef[] {
  return stageCatalog(archetype);
}

export function programDayNumber(startDate: string, date: string): number {
  return daysBetween(startDate, date) + 1;
}

export function inCycle(startDate: string, date: string): boolean {
  const n = programDayNumber(startDate, date);
  return n >= 1 && n <= 66;
}

export function frequencyLabel(frequency: Frequency): string {
  if (frequency.kind === "daily") return "Daily";
  if (frequency.kind === "weekly") return `${frequency.times}× week`;
  const days = [...frequency.days].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
  return days.map((d) => weekdayName(d)).join(" · ");
}

export function difficultyLabel(difficulty: Difficulty): string {
  if (difficulty === "elite") return "Elite";
  return difficulty.slice(0, 1).toUpperCase() + difficulty.slice(1);
}

function shiftDifficulty(difficulty: Difficulty, steps: number): Difficulty {
  const index = DIFFICULTY_ORDER.indexOf(difficulty);
  const next = Math.min(DIFFICULTY_ORDER.length - 1, Math.max(0, index + steps));
  return DIFFICULTY_ORDER[next];
}

export function weeklyTarget(habit: Habit, date: string, cycleStart: string): number {
  if (habit.frequency.kind !== "weekly") return 0;
  const dates = weekDates(date);
  const cycleEnd = addDays(cycleStart, 65);
  const available = dates.filter((d) => d >= cycleStart && d <= cycleEnd).length;
  return Math.min(habit.frequency.times, available);
}

export function isDue(habit: Habit, date: string, days: Record<string, DayRecord>, cycleStart: string): boolean {
  if (!inCycle(cycleStart, date)) return false;
  const frequency = habit.frequency;
  if (frequency.kind === "daily") return true;
  if (frequency.kind === "weekdays") return frequency.days.includes(weekday(date));
  const status = days[date]?.tasks[habit.id]?.status;
  if (status === "done" || status === "skipped") return true;
  const target = weeklyTarget(habit, date, cycleStart);
  if (target <= 0) return false;
  const done = weekDates(date).filter((d) => days[d]?.tasks[habit.id]?.status === "done").length;
  return done < target;
}

function isScheduledDay(habit: Habit, date: string): boolean {
  if (habit.frequency.kind === "daily") return true;
  if (habit.frequency.kind === "weekdays") return habit.frequency.days.includes(weekday(date));
  return false;
}

function previousScheduled(habit: Habit, from: string, cycleStart: string): string | null {
  let cursor = from;
  for (let i = 0; i < 400; i += 1) {
    if (cursor < cycleStart) return null;
    if (isScheduledDay(habit, cursor)) return cursor;
    cursor = addDays(cursor, -1);
  }
  return null;
}

export function habitStreak(habit: Habit, today: string, days: Record<string, DayRecord>, cycleStart: string): number {
  if (habit.frequency.kind === "weekly") return weeklyStreak(habit, today, days, cycleStart);
  const statusToday = days[today]?.tasks[habit.id]?.status;
  let cursor: string | null;
  if (isScheduledDay(habit, today)) {
    if (statusToday === "done") cursor = today;
    else if (statusToday === "skipped") return 0;
    else cursor = previousScheduled(habit, addDays(today, -1), cycleStart);
  } else {
    cursor = previousScheduled(habit, today, cycleStart);
  }
  let count = 0;
  while (cursor && count < 400) {
    if (days[cursor]?.tasks[habit.id]?.status === "done") {
      count += 1;
      cursor = previousScheduled(habit, addDays(cursor, -1), cycleStart);
    } else break;
  }
  return count;
}

function weeklyStreak(habit: Habit, today: string, days: Record<string, DayRecord>, cycleStart: string): number {
  if (habit.frequency.kind !== "weekly") return 0;
  let week = weekStart(today);
  const first = weekStart(cycleStart);
  let count = 0;
  let guard = 0;
  let skippedOpen = false;
  while (week >= first && guard < 80) {
    guard += 1;
    const dates = weekDates(week).filter((d) => d >= cycleStart && d <= addDays(cycleStart, 65));
    const target = weeklyTarget(habit, week, cycleStart);
    const done = dates.filter((d) => days[d]?.tasks[habit.id]?.status === "done").length;
    const weekEnd = addDays(weekStart(week), 6);
    const closed = today > weekEnd;
    if (!closed && !skippedOpen) {
      let remaining = 0;
      for (const d of dates) {
        if (d > today) remaining += 1;
        else if (d === today && days[d]?.tasks[habit.id]?.status !== "done") remaining += 1;
      }
      if (done >= target && target > 0) count += 1;
      else if (target > 0 && done + remaining < target) return 0;
      skippedOpen = true;
      week = addDays(week, -7);
      continue;
    }
    if (target > 0 && done >= target) count += 1;
    else break;
    week = addDays(week, -7);
  }
  return count;
}

export function bestHabitStreak(habit: Habit, today: string, days: Record<string, DayRecord>, cycleStart: string): number {
  if (habit.frequency.kind === "weekly") {
    let best = 0;
    let run = 0;
    let week = weekStart(cycleStart);
    const last = weekStart(today);
    while (week <= last) {
      const dates = weekDates(week).filter((d) => d >= cycleStart && d <= addDays(cycleStart, 65) && d <= today);
      const target = weeklyTarget(habit, week, cycleStart);
      const done = dates.filter((d) => days[d]?.tasks[habit.id]?.status === "done").length;
      const weekEnd = addDays(week, 6);
      if (target > 0 && done >= target) run += 1;
      else if (today > weekEnd) run = 0;
      best = Math.max(best, run);
      week = addDays(week, 7);
    }
    return Math.max(best, habitStreak(habit, today, days, cycleStart));
  }
  let best = 0;
  let run = 0;
  for (let i = 0; i < 66; i += 1) {
    const date = addDays(cycleStart, i);
    if (date > today) break;
    if (!isScheduledDay(habit, date)) continue;
    const status = days[date]?.tasks[habit.id]?.status;
    if (status === "done") {
      run += 1;
      best = Math.max(best, run);
    } else if (date < today || status === "skipped") {
      run = 0;
    }
  }
  return best;
}

function blankTask(): TaskState {
  return { status: "todo", xpDelta: 0 };
}

export function doneCount(day: DayRecord | undefined): number {
  if (!day) return 0;
  return day.dueIds.filter((id) => day.tasks[id]?.status === "done").length;
}

export function dayThreshold(dueCount: number): number {
  if (dueCount <= 0) return 0;
  return Math.min(2, dueCount);
}

export function ensureDay(
  habits: Habit[],
  days: Record<string, DayRecord>,
  date: string,
  cycleStart: string,
): DayRecord {
  const existing = days[date];
  const programDay = programDayNumber(cycleStart, date);
  const due = habits
    .filter((habit) => isDue(habit, date, days, cycleStart))
    .map((habit) => habit.id)
    .sort();
  const dueIds = Array.from(new Set([...(existing?.dueIds ?? []), ...due])).sort();
  const tasks = { ...(existing?.tasks ?? {}) };
  let changed = !existing;
  for (const id of dueIds) {
    if (!tasks[id]) {
      tasks[id] = blankTask();
      changed = true;
    }
  }
  if (
    existing &&
    !changed &&
    existing.programDay === programDay &&
    existing.dueIds.length === dueIds.length &&
    existing.dueIds.every((id, index) => id === dueIds[index])
  ) {
    return existing;
  }
  return {
    date,
    programDay,
    dueIds,
    tasks,
    mood: existing?.mood,
    journal: existing?.journal,
    streakCounted: existing?.streakCounted ?? false,
    skipDayUsed: existing?.skipDayUsed ?? false,
    missed: existing?.missed,
  };
}

function applyXp(xp: number, previousDelta: number, desired: number): { xp: number; xpDelta: number } {
  const base = xp - previousDelta;
  const next = Math.max(0, base + desired);
  return { xp: next, xpDelta: next - base };
}

function bumpStreak(state: AppState, day: DayRecord): { state: AppState; day: DayRecord } {
  const threshold = dayThreshold(day.dueIds.length);
  if (threshold > 0 && doneCount(day) >= threshold && !day.streakCounted) {
    const streak = state.streak + 1;
    return {
      state: { ...state, streak, bestStreak: Math.max(state.bestStreak, streak) },
      day: { ...day, streakCounted: true, missed: false },
    };
  }
  return { state, day };
}

function rewindStreak(state: AppState, day: DayRecord): { state: AppState; day: DayRecord } {
  if (day.streakCounted && doneCount(day) < dayThreshold(day.dueIds.length)) {
    return {
      state: { ...state, streak: Math.max(0, state.streak - 1) },
      day: { ...day, streakCounted: false },
    };
  }
  return { state, day };
}

function orderDays(days: number[]): number[] {
  return [...days].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
}

function chooseSplit(profile: Profile): string[] {
  const count = Math.min(7, Math.max(1, profile.workoutDays.length));
  const split = [...(SPLITS[profile.archetype][count] ?? SPLITS[profile.archetype][3])];
  if (profile.goals.includes("endurance") && profile.archetype !== "runner" && !split.includes("cond") && split.length > 0) {
    const library = TRAINING[profile.archetype];
    if (library.cond) split[split.length - 1] = "cond";
    else if (library.zone2) split[split.length - 1] = "zone2";
  }
  return split;
}

function proteinGrams(profile: Profile): number {
  if (profile.goals.includes("strength")) return 180;
  if (profile.goals.includes("fat-loss")) return 170;
  return 160;
}

function dailyTemplates(profile: Profile): { template: Omit<Habit, "id" | "createdAt" | "frequency" | "workout" | "focusLifts"> & { workout?: boolean; focusLifts?: string[] }; frequency: Frequency; baseline?: string }[] {
  const grams = proteinGrams(profile);
  const steps = profile.archetype === "runner" ? "8,000" : profile.goals.includes("fat-loss") || profile.goals.includes("endurance") ? "12,000" : "10,000";
  const goku = profile.archetype === "goku";
  const stepDetail =
    profile.archetype === "runner"
      ? "8,000 easy steps on top of running, or a full day on your feet."
      : `${steps} steps. Walks count. Don't cram them into the hour before a heavy lift.`;
  return [
    {
      baseline: "protein",
      frequency: { kind: "daily" },
      template: {
        name: goku ? "Power-Up Protein" : "Protein Target",
        icon: "🥩",
        difficulty: "medium",
        category: "nutrition",
        detail: `Hit about ${grams}g from eggs, meat, fish, yogurt, rice, and potatoes. Gluten-free only — skip bread, pasta, soy sauce, beer, seitan, and anything breaded.`,
        workout: false,
        focusLifts: [],
      },
    },
    {
      baseline: "water",
      frequency: { kind: "daily" },
      template: {
        name: "Hydration",
        icon: "💧",
        difficulty: "easy",
        category: "nutrition",
        detail: "About 3 liters of water. More if the session runs long or the weather is hot.",
        workout: false,
        focusLifts: [],
      },
    },
    {
      baseline: "sleep",
      frequency: { kind: "daily" },
      template: {
        name: goku ? "Deep Recovery" : "Recovery Sleep",
        icon: "🌙",
        difficulty: "medium",
        category: "recovery",
        detail: "7.5 hours or more, in a steady window when you can.",
        workout: false,
        focusLifts: [],
      },
    },
    {
      baseline: "steps",
      frequency: { kind: "daily" },
      template: {
        name: goku ? "Step Quest" : "Daily Steps",
        icon: "👟",
        difficulty: profile.goals.includes("fat-loss") ? "hard" : "medium",
        category: "conditioning",
        detail: stepDetail,
        workout: false,
        focusLifts: [],
      },
    },
    {
      frequency: { kind: "daily" },
      template: {
        name: "Clean Fuel",
        icon: "🥗",
        difficulty: "hard",
        category: "nutrition",
        detail:
          "Gluten-free and no junk today. Plates from meat, eggs, fish, rice, potatoes, fruit, vegetables, and dairy you tolerate.",
        workout: false,
        focusLifts: [],
      },
    },
    {
      baseline: "mobility",
      frequency: { kind: "daily" },
      template: {
        name: "Mobility",
        icon: "🧘",
        difficulty: "easy",
        category: "recovery",
        detail: "Eight minutes for hips, mid-back, and shoulders.",
        workout: false,
        focusLifts: [],
      },
    },
  ];
}

export function generateHabits(profile: Profile): Habit[] {
  const days = orderDays(profile.workoutDays.length ? profile.workoutDays : [1, 3, 5]);
  const split = chooseSplit({ ...profile, workoutDays: days });
  const createdAt = new Date().toISOString();
  const library = TRAINING[profile.archetype];
  const habits: Habit[] = [];

  split.forEach((key, index) => {
    const source = library[key];
    if (!source) return;
    const day = days[index % days.length];
    let difficulty = source.difficulty;
    if (profile.goals.includes("strength") && source.category === "workout") difficulty = "elite";
    if (profile.goals.includes("consistency")) difficulty = shiftDifficulty(difficulty, -1);
    if (!profile.baseline.includes("lifts")) difficulty = shiftDifficulty(difficulty, -1);
    const minutes = profile.sessionMinutes;
    habits.push({
      id: uid(),
      name: source.name,
      detail: `${source.detail} Plan on about ${minutes} minutes.`,
      icon: source.icon,
      difficulty,
      frequency: { kind: "weekdays", days: [day] },
      category: source.category,
      workout: true,
      focusLifts: source.focusLifts ?? [],
      createdAt,
    });
  });

  for (const row of dailyTemplates(profile)) {
    let difficulty = row.template.difficulty;
    if (row.baseline && profile.baseline.includes(row.baseline)) difficulty = shiftDifficulty(difficulty, -1);
    if (profile.goals.includes("consistency") && difficulty !== "easy") difficulty = shiftDifficulty(difficulty, -1);
    habits.push({
      id: uid(),
      name: row.template.name,
      detail: row.template.detail,
      icon: row.template.icon,
      difficulty,
      frequency: row.frequency,
      category: row.template.category,
      workout: false,
      focusLifts: [],
      createdAt,
    });
  }

  let readDifficulty: Difficulty = "easy";
  if (profile.goals.includes("consistency")) readDifficulty = "easy";
  habits.push({
    id: uid(),
    name: "Read 10 Pages",
    detail: "Ten pages of a paper book, or ten quiet minutes with one.",
    icon: "📖",
    difficulty: readDifficulty,
    frequency: { kind: "weekly", times: 3 },
    category: "mind",
    workout: false,
    focusLifts: [],
    createdAt,
  });

  return habits;
}

export function currentStage(state: AppState, today: string): StageDef {
  const archetype = state.profile?.archetype ?? state.program?.archetype ?? "goku";
  const stages = stagesFor(archetype);
  const start = state.program?.startDate ?? today;
  const day = state.program ? Math.min(66, Math.max(1, programDayNumber(start, today))) : 1;
  const level = levelForXp(state.xp);
  const streak = state.streak;
  let index = 0;
  for (let i = 0; i < stages.length; i += 1) {
    const stage = stages[i];
    if (stage.finale) {
      if (day >= 66) index = i;
      continue;
    }
    if (day >= stage.day || level >= stage.level || streak >= stage.streak) index = i;
  }
  return stages[index];
}

export function stageProgress(state: AppState, today: string): { current: StageDef; next: StageDef | null; hints: string[] } {
  const archetype = state.profile?.archetype ?? "goku";
  const stages = stagesFor(archetype);
  const current = currentStage(state, today);
  const index = Math.max(0, stages.findIndex((stage) => stage.id === current.id));
  const next = stages[index + 1] ?? null;
  if (!next) return { current, next: null, hints: [] };
  if (next.finale) return { current, next, hints: ["Day 66 of this cycle"] };
  const start = state.program?.startDate ?? today;
  const day = state.program ? programDayNumber(start, today) : 1;
  const level = levelForXp(state.xp);
  const hints: string[] = [];
  if (day < next.day) hints.push(`Day ${next.day}`);
  if (level < next.level) hints.push(`Level ${next.level}`);
  if (state.streak < next.streak) hints.push(`${next.streak}-day streak`);
  return { current, next, hints };
}

export function quoteFor(date: string): { category: string; text: string } {
  const categories = Object.keys(QUOTES);
  const n = Math.abs(daysBetween("2024-01-01", date));
  const category = categories[n % categories.length];
  const list = QUOTES[category];
  return { category, text: list[Math.floor(n / categories.length) % list.length] };
}

export function convertWeight(weight: number, from: Unit, to: Unit): number {
  if (from === to || !Number.isFinite(weight)) return weight;
  const lb = from === "lb" ? weight : weight / 0.45359237;
  return to === "lb" ? lb : lb * 0.45359237;
}

export function roundWeight(weight: number): number {
  return Math.round(weight * 10) / 10;
}

export function formatWeight(weight: number): string {
  if (!Number.isFinite(weight)) return "0";
  const rounded = roundWeight(weight);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function epley(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export interface SetPoint {
  date: string;
  sessionId: string;
  sessionName: string;
  topWeight: number;
  topReps: number;
  e1rm: number;
  sets: { weight: number; reps: number }[];
}

export function exerciseHistory(workouts: WorkoutSession[], exerciseId: string, unit: Unit): SetPoint[] {
  const rows: (SetPoint & { at: string })[] = [];
  for (const session of workouts) {
    const exercise = session.exercises.find((item) => item.exerciseId === exerciseId);
    if (!exercise) continue;
    const sets = exercise.sets.filter((set) => set.done && set.reps > 0);
    if (!sets.length) continue;
    let topWeight = 0;
    let topReps = 0;
    let best = 0;
    const converted = sets.map((set) => {
      const weight = convertWeight(set.weight, session.unit, unit);
      const estimate = epley(weight, set.reps);
      if (weight > topWeight || (weight === topWeight && set.reps > topReps)) {
        topWeight = weight;
        topReps = set.reps;
      }
      best = Math.max(best, estimate);
      return { weight, reps: set.reps };
    });
    rows.push({
      date: session.date,
      at: session.finishedAt,
      sessionId: session.id,
      sessionName: session.name,
      topWeight,
      topReps,
      e1rm: best,
      sets: converted,
    });
  }
  rows.sort((a, b) => a.at.localeCompare(b.at));
  return rows.map(({ at: _at, ...row }) => row);
}

export function lastSetsFor(workouts: WorkoutSession[], exerciseId: string): { unit: Unit; sets: { weight: number; reps: number }[] } | null {
  const previous = [...workouts].reverse().find((session) =>
    session.exercises.some((exercise) => exercise.exerciseId === exerciseId && exercise.sets.some((set) => set.done && set.reps > 0)),
  );
  if (!previous) return null;
  const exercise = previous.exercises.find((item) => item.exerciseId === exerciseId);
  if (!exercise) return null;
  const sets = exercise.sets.filter((set) => set.reps > 0);
  if (!sets.length) return null;
  return { unit: previous.unit, sets: sets.map((set) => ({ weight: set.weight, reps: set.reps })) };
}

export function lastWorkout(workouts: WorkoutSession[]): WorkoutSession | null {
  const finished = workouts.filter((session) => session.finishedAt);
  if (!finished.length) return null;
  return [...finished].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt)).at(-1) ?? null;
}

export const SWITCH_SIDE_SECONDS = 4;

export interface PlanStretch {
  stretchId: string;
  name: string;
  cue: string;
  seconds: number;
  sides: number;
  perSide: boolean;
}

export interface TimerStep {
  kind: "hold" | "switch" | "rest";
  stretchId: string;
  name: string;
  cue: string;
  seconds: number;
  label: string;
}

export interface StretchLog {
  date: string;
  sessionId: string;
  sessionName: string;
  seconds: number;
  sides: number;
  perSide: boolean;
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function normalizeLoggedStretch(item: MobilityStretchLog): MobilityStretchLog {
  return {
    stretchId: item.stretchId,
    name: item.name.trim(),
    seconds: clampInt(item.seconds, 5, 300, 30),
    sides: clampInt(item.sides, 1, 6, 1),
    perSide: Boolean(item.perSide),
  };
}

function normalizeRoutine(routine: MobilityRoutine): MobilityRoutine | null {
  const name = routine.name.trim();
  if (!name) return null;
  const stretches = routine.stretches
    .filter((item) => item.stretchId)
    .map((item) => ({
      stretchId: item.stretchId,
      seconds: clampInt(item.seconds, 5, 300, 30),
      sides: clampInt(item.sides, 1, 6, 1),
    }));
  if (!stretches.length) return null;
  return { id: routine.id, name, blurb: routine.blurb.trim(), stretches };
}

export function isMobilityQuest(habit: Habit): boolean {
  return /mobility/i.test(habit.name);
}

export function openMobilityQuest(state: AppState, today: string): Habit | null {
  const row = tasksForDate(state, today).find((item) => isMobilityQuest(item.habit) && item.task.status === "todo");
  return row?.habit ?? null;
}

export function lastMobilitySession(sessions: MobilitySession[]): MobilitySession | null {
  const finished = sessions.filter((session) => session.finishedAt);
  if (!finished.length) return null;
  return [...finished].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt)).at(-1) ?? null;
}

export function stretchHistory(sessions: MobilitySession[], stretchId: string): StretchLog[] {
  const rows: (StretchLog & { at: string })[] = [];
  for (const session of sessions) {
    const stretch = session.stretches.find((item) => item.stretchId === stretchId);
    if (!stretch || stretch.seconds <= 0) continue;
    rows.push({
      date: session.date,
      at: session.finishedAt,
      sessionId: session.id,
      sessionName: session.name,
      seconds: stretch.seconds,
      sides: stretch.sides,
      perSide: stretch.perSide,
    });
  }
  rows.sort((a, b) => a.at.localeCompare(b.at));
  return rows.map(({ at: _at, ...row }) => row);
}

export function buildMobilityPlan(items: PlanStretch[], restSeconds: number): TimerStep[] {
  const rest = clampInt(restSeconds, 0, 60, 8);
  const usable = items.filter((item) => item.name.trim() && item.seconds > 0);
  const steps: TimerStep[] = [];
  usable.forEach((item, itemIndex) => {
    const seconds = clampInt(item.seconds, 5, 300, 30);
    const count = clampInt(item.sides, 1, 6, 1);
    for (let side = 0; side < count; side += 1) {
      if (side > 0 && item.perSide) {
        steps.push({
          kind: "switch",
          stretchId: item.stretchId,
          name: item.name,
          cue: "Set up the other side.",
          seconds: SWITCH_SIDE_SECONDS,
          label: "Switch sides",
        });
      } else if (side > 0 && rest > 0) {
        steps.push({
          kind: "rest",
          stretchId: item.stretchId,
          name: item.name,
          cue: "",
          seconds: rest,
          label: "Next round",
        });
      }
      const label = item.perSide && count > 1 ? `Side ${side + 1}` : count > 1 ? `Round ${side + 1}` : "Hold";
      steps.push({
        kind: "hold",
        stretchId: item.stretchId,
        name: item.name,
        cue: item.cue,
        seconds,
        label,
      });
    }
    if (itemIndex < usable.length - 1 && rest > 0) {
      const upcoming = usable[itemIndex + 1];
      steps.push({
        kind: "rest",
        stretchId: upcoming.stretchId,
        name: upcoming.name,
        cue: "",
        seconds: rest,
        label: "Next stretch",
      });
    }
  });
  return steps;
}

export function routinePlanStretches(routine: MobilityRoutine, stretches: Stretch[]): PlanStretch[] {
  const rows: PlanStretch[] = [];
  for (const item of routine.stretches) {
    const stretch = stretches.find((entry) => entry.id === item.stretchId);
    if (!stretch) continue;
    rows.push({
      stretchId: stretch.id,
      name: stretch.name,
      cue: stretch.cue,
      seconds: item.seconds,
      sides: item.sides,
      perSide: stretch.perSide,
    });
  }
  return rows;
}

function cloneStretches(): Stretch[] {
  return STARTER_STRETCHES.map((stretch) => ({ ...stretch }));
}

function cloneRoutines(): MobilityRoutine[] {
  return STARTER_ROUTINES.map((routine) => ({
    ...routine,
    stretches: routine.stretches.map((item) => ({ ...item })),
  }));
}

function isLoadableState(value: unknown): value is Record<string, unknown> & { version: 1 | 2 } {
  if (!value || typeof value !== "object") return false;
  const state = value as { version?: unknown; habits?: unknown; workouts?: unknown; xp?: unknown; days?: unknown };
  if (state.version !== 1 && state.version !== 2) return false;
  return Array.isArray(state.habits) && Array.isArray(state.workouts) && typeof state.xp === "number" && !!state.days && typeof state.days === "object";
}

export function migrateState(value: unknown): AppState | null {
  if (!isLoadableState(value)) return null;
  const raw = value as {
    version: 1 | 2;
    stretches?: Stretch[];
    mobilitySessions?: MobilitySession[];
    routines?: MobilityRoutine[];
    mobilityRestSeconds?: unknown;
  };
  const legacy = raw.version !== 2;
  const rest = typeof raw.mobilityRestSeconds === "number" ? clampInt(raw.mobilityRestSeconds, 0, 60, 8) : 8;
  return {
    ...(value as unknown as AppState),
    version: 2,
    stretches: !legacy && Array.isArray(raw.stretches) ? raw.stretches : cloneStretches(),
    mobilitySessions: Array.isArray(raw.mobilitySessions) ? raw.mobilitySessions : [],
    routines: !legacy && Array.isArray(raw.routines) ? raw.routines : cloneRoutines(),
    mobilityRestSeconds: rest,
  };
}

function detectsPr(previous: WorkoutSession[], session: WorkoutSession): boolean {
  for (const exercise of session.exercises) {
    const doneSets = exercise.sets.filter((set) => set.done && set.reps > 0 && set.weight > 0);
    if (!doneSets.length) continue;
    const top = Math.max(...doneSets.map((set) => convertWeight(set.weight, session.unit, "lb")));
    let prior = 0;
    for (const workout of previous) {
      const match = workout.exercises.find((item) => item.exerciseId === exercise.exerciseId);
      if (!match) continue;
      for (const set of match.sets) {
        if (!set.done || set.reps <= 0 || set.weight <= 0) continue;
        prior = Math.max(prior, convertWeight(set.weight, workout.unit, "lb"));
      }
    }
    if (top > prior + 0.05) return true;
  }
  return false;
}

export function tasksForDate(state: AppState, date: string): { habit: Habit; task: TaskState }[] {
  const start = state.program?.startDate ?? date;
  const day = state.days[date];
  const rows = state.habits
    .filter((habit) => {
      const task = day?.tasks[habit.id];
      if (task && task.status !== "todo") return true;
      return state.program ? isDue(habit, date, state.days, start) : false;
    })
    .map((habit) => ({ habit, task: day?.tasks[habit.id] ?? blankTask() }));
  return rows;
}

export function completionStats(state: AppState, today: string): { done: number; due: number; rate: number; metDays: number } {
  if (!state.program) return { done: 0, due: 0, rate: 0, metDays: 0 };
  let done = 0;
  let due = 0;
  let metDays = 0;
  for (let i = 0; i < 66; i += 1) {
    const date = addDays(state.program.startDate, i);
    if (date > today) break;
    const day = state.days[date];
    if (!day) continue;
    due += day.dueIds.length;
    done += doneCount(day);
    if (day.streakCounted) metDays += 1;
  }
  return { done, due, rate: due ? done / due : 0, metDays };
}

export function habitReport(habit: Habit, state: AppState, today: string): { done: number; slots: number; rate: number; streak: number; best: number } {
  const start = state.program?.startDate ?? today;
  let slots = 0;
  let done = 0;
  if (habit.frequency.kind === "weekly") {
    const seen = new Set<string>();
    for (let i = 0; i < 66; i += 1) {
      const date = addDays(start, i);
      if (date > today) break;
      const week = weekStart(date);
      if (seen.has(week)) continue;
      seen.add(week);
      const target = weeklyTarget(habit, date, start);
      slots += target;
      const dates = weekDates(date).filter((item) => item >= start && item <= today && item <= addDays(start, 65));
      done += dates.filter((item) => state.days[item]?.tasks[habit.id]?.status === "done").length;
    }
  } else {
    for (let i = 0; i < 66; i += 1) {
      const date = addDays(start, i);
      if (date > today) break;
      if (!isScheduledDay(habit, date)) continue;
      slots += 1;
      if (state.days[date]?.tasks[habit.id]?.status === "done") done += 1;
    }
  }
  return {
    done,
    slots,
    rate: slots ? done / slots : 0,
    streak: habitStreak(habit, today, state.days, start),
    best: bestHabitStreak(habit, today, state.days, start),
  };
}

export function cycleDates(startDate: string): string[] {
  return Array.from({ length: 66 }, (_, index) => addDays(startDate, index));
}

function archiveCycle(state: AppState, today: string, reason: ArchiveReason, streak: number) {
  const program = state.program;
  if (!program) return null;
  const end = addDays(today, -1);
  let met = 0;
  let cursor = program.startDate;
  const last = end < program.startDate ? program.startDate : end;
  while (cursor <= last && cursor <= addDays(program.startDate, 65)) {
    if (state.days[cursor]?.streakCounted) met += 1;
    cursor = addDays(cursor, 1);
  }
  return {
    id: program.id,
    cycle: program.cycle,
    archetype: program.archetype,
    startDate: program.startDate,
    endDate: end < program.startDate ? program.startDate : end,
    reason,
    daysMet: met,
    bestStreak: Math.max(state.bestStreak, streak),
  };
}

function beginCycle(
  state: AppState,
  today: string,
  reason: ArchiveReason,
  options: { regenerate?: boolean; archetype?: Archetype; notice?: Notice | null; keepHardMode?: boolean },
): AppState {
  if (!state.program || !state.profile) return state;
  const archived = archiveCycle(state, today, reason, state.streak);
  const archetype = options.archetype ?? state.profile.archetype;
  const profile: Profile = { ...state.profile, archetype };
  const habits = options.regenerate ? generateHabits(profile) : state.habits;
  const hardMode = options.keepHardMode === false ? false : state.program.hardMode;
  const days = { ...state.days };
  delete days[today];
  const draft: AppState = {
    ...state,
    profile,
    habits,
    days,
    streak: 0,
    program: {
      id: uid(),
      cycle: state.program.cycle + 1,
      archetype,
      goals: profile.goals,
      startDate: today,
      hardMode,
      hardSkipAvailable: true,
      status: "active",
      lastResolvedDate: addDays(today, -1),
    },
    archives: archived ? [...state.archives, archived] : state.archives,
    notice: options.notice === undefined ? { title: "New cycle", body: "Day 1 starts today. Power level, logged workouts, mobility sessions, and photos stay." } : options.notice,
    pendingCelebration: null,
  };
  return {
    ...draft,
    celebratedLevel: levelForXp(draft.xp),
    celebratedStage: currentStage(draft, today).id,
  };
}

function processMisses(state: AppState, today: string): AppState {
  if (!state.program || state.program.status !== "active") return state;
  const yesterday = addDays(today, -1);
  const todayNumber = programDayNumber(state.program.startDate, today);
  if (state.program.lastResolvedDate >= yesterday) {
    if (todayNumber > 66) {
      const archived = archiveCycle(state, today, "completed", state.streak);
      const archives = archived && !state.archives.some((item) => item.id === archived.id) ? [...state.archives, archived] : state.archives;
      return {
        ...state,
        archives,
        program: { ...state.program, status: "completed", lastResolvedDate: yesterday },
        notice: state.notice ?? {
          title: "Cycle complete",
          body: "Sixty-six days are on the board. Start another cycle whenever you want. Your level stays.",
        },
      };
    }
    return state;
  }

  let program = state.program;
  let streak = state.streak;
  let bestStreak = state.bestStreak;
  let days = { ...state.days };
  let notice = state.notice;
  let cursor = addDays(program.lastResolvedDate, 1);
  let guard = 0;

  while (cursor <= yesterday && guard < 80) {
    guard += 1;
    const number = programDayNumber(program.startDate, cursor);
    if (number < 1 || number > 66) break;
    let day = ensureDay(state.habits, days, cursor, program.startDate);
    const threshold = dayThreshold(day.dueIds.length);
    const met = threshold > 0 && doneCount(day) >= threshold;
    if (threshold === 0) {
      days = { ...days, [cursor]: day };
    } else if (met) {
      if (!day.streakCounted) {
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        day = { ...day, streakCounted: true, missed: false };
      }
      days = { ...days, [cursor]: day };
    } else if (program.hardMode && program.hardSkipAvailable && !day.skipDayUsed) {
      program = { ...program, hardSkipAvailable: false };
      days = { ...days, [cursor]: { ...day, skipDayUsed: true, missed: false } };
      notice = {
        title: "Skip day used",
        body: "Hard mode forgave one missed day. The next miss restarts the program at Day 1.",
      };
    } else if (program.hardMode) {
      const snapshot: AppState = { ...state, program, streak, bestStreak, days, notice };
      return beginCycle(snapshot, today, "hard-reset", {
        notice: {
          title: "Hard mode reset",
          body: "A missed day sent the program back to Day 1. The streak cleared. Habits stay locked until you turn Hard Mode off.",
        },
      });
    } else {
      if (streak > 0) {
        notice = notice ?? {
          title: "Streak reset",
          body: "A day closed with fewer than 2 quests done. The 66-day program keeps going.",
        };
      }
      streak = 0;
      days = { ...days, [cursor]: { ...day, missed: true } };
    }
    cursor = addDays(cursor, 1);
  }

  let status = program.status;
  if (programDayNumber(program.startDate, today) > 66) {
    status = "completed";
    notice = notice ?? {
      title: "Cycle complete",
      body: "Sixty-six days are on the board. Start another cycle whenever you want. Your level stays.",
    };
  }

  const next: AppState = {
    ...state,
    streak,
    bestStreak,
    days,
    notice,
    program: { ...program, status, lastResolvedDate: yesterday },
  };
  if (status === "completed" && state.program.status === "active") {
    const archived = archiveCycle(next, today, "completed", streak);
    if (archived && !next.archives.some((item) => item.id === archived.id)) next.archives = [...next.archives, archived];
  }
  return next;
}

function touchToday(state: AppState, today: string): AppState {
  if (!state.program || state.program.status !== "active") return state;
  const number = programDayNumber(state.program.startDate, today);
  if (number < 1 || number > 66) return state;
  const day = ensureDay(state.habits, state.days, today, state.program.startDate);
  if (day === state.days[today]) return state;
  return { ...state, days: { ...state.days, [today]: day } };
}

function syncAchievements(state: AppState, today: string): AppState {
  const have = { ...state.achievements };
  let added = false;
  const grant = (id: string) => {
    if (!have[id]) {
      have[id] = new Date().toISOString();
      added = true;
    }
  };
  const anyDone = Object.values(state.days).some((day) => Object.values(day.tasks).some((task) => task.status === "done"));
  if (anyDone) grant("first-quest");
  for (const day of Object.values(state.days)) {
    if (day.dueIds.length > 0 && day.dueIds.every((id) => day.tasks[id]?.status === "done")) {
      grant("perfect-day");
      break;
    }
  }
  const best = Math.max(state.streak, state.bestStreak);
  for (const mark of [7, 14, 21, 30, 45, 66]) {
    if (best >= mark) grant(`streak-${mark}`);
  }
  if (state.program?.status === "completed" || state.archives.some((item) => item.reason === "completed")) grant("cycle-done");
  if (state.workouts.length >= 1) grant("first-session");
  if (state.workouts.length >= 10) grant("sessions-10");
  if (state.workouts.some((session) => session.pr)) grant("pr");
  const level = levelForXp(state.xp);
  if (level >= 5) grant("level-5");
  if (level >= 10) grant("level-10");
  if (state.profile) {
    const stages = stagesFor(state.profile.archetype);
    const index = stages.findIndex((stage) => stage.id === currentStage(state, today).id);
    if (index >= 1) grant("stage-2");
    if (stages[index]?.finale) grant("stage-final");
  }
  if (!added) return state;
  return { ...state, achievements: have };
}

function maybeCelebrate(prev: AppState, next: AppState, today: string): AppState {
  if (!next.onboarded || !next.profile) return next;
  if (next.pendingCelebration) return next;
  const stages = stagesFor(next.profile.archetype);
  const stage = currentStage(next, today);
  const nextIndex = stages.findIndex((item) => item.id === stage.id);
  const seenIndex = stages.findIndex((item) => item.id === next.celebratedStage);
  const safeSeen = seenIndex < 0 ? 0 : seenIndex;
  const sameArchetype = prev.profile?.archetype === next.profile.archetype;
  const stageUp = sameArchetype && nextIndex > safeSeen;
  const level = levelForXp(next.xp);
  const levelUp = level > next.celebratedLevel;
  if (!stageUp && !levelUp) return next;
  const celebration: Celebration = {
    kind: stageUp && levelUp ? "both" : levelUp ? "level" : "stage",
    level,
    stageId: stageUp ? stage.id : undefined,
  };
  return { ...next, pendingCelebration: celebration };
}

function after(prev: AppState, draft: AppState, today: string): AppState {
  const base = draft === prev ? prev : draft;
  const synced = base === prev ? base : syncAchievements(base, today);
  return maybeCelebrate(prev, synced, today);
}

export function initialState(): AppState {
  return {
    version: 2,
    onboarded: false,
    profile: null,
    program: null,
    habits: [],
    days: {},
    xp: 0,
    streak: 0,
    bestStreak: 0,
    achievements: {},
    exercises: STARTER_EXERCISES.map((exercise) => ({ ...exercise })),
    workouts: [],
    stretches: cloneStretches(),
    mobilitySessions: [],
    routines: cloneRoutines(),
    mobilityRestSeconds: 8,
    focusDate: "",
    focusCount: 0,
    motivationDate: null,
    celebratedLevel: 1,
    celebratedStage: "goku-base",
    archives: [],
    pendingCelebration: null,
    notice: null,
  };
}

export type Action =
  | { type: "TICK"; today: string }
  | { type: "ONBOARD"; today: string; profile: Omit<Profile, "name" | "glutenFree" | "unit"> & { unit?: Unit } }
  | { type: "COMPLETE"; today: string; habitId: string }
  | { type: "SKIP"; today: string; habitId: string }
  | { type: "UNDO"; today: string; habitId: string }
  | { type: "ADD_HABIT"; today: string; habit: Habit }
  | { type: "UPDATE_HABIT"; today: string; habit: Habit }
  | { type: "DELETE_HABIT"; today: string; id: string }
  | { type: "SET_HARD"; today: string; on: boolean }
  | { type: "SET_UNIT"; today: string; unit: Unit }
  | { type: "JOURNAL"; today: string; mood?: 1 | 2 | 3 | 4 | 5; text?: string }
  | { type: "DISMISS_MOTIVATION"; today: string }
  | { type: "DISMISS_CELEBRATION"; today: string }
  | { type: "DISMISS_NOTICE"; today: string }
  | { type: "FOCUS_DONE"; today: string }
  | { type: "ADD_EXERCISE"; today: string; exercise: Exercise }
  | { type: "FINISH_WORKOUT"; today: string; session: WorkoutSession; habitId?: string }
  | { type: "DELETE_WORKOUT"; today: string; id: string }
  | { type: "ADD_STRETCH"; today: string; stretch: Stretch }
  | { type: "FINISH_MOBILITY"; today: string; session: MobilitySession; habitId?: string }
  | { type: "DELETE_MOBILITY"; today: string; id: string }
  | { type: "UPDATE_ROUTINE"; today: string; routine: MobilityRoutine }
  | { type: "SET_MOBILITY_REST"; today: string; seconds: number }
  | { type: "RESTART"; today: string; reason: ArchiveReason; regenerate?: boolean; archetype?: Archetype }
  | { type: "IMPORT"; today: string; state: AppState };

function locked(state: AppState): boolean {
  return Boolean(state.program?.hardMode);
}

function mutateTask(state: AppState, today: string, habitId: string, desired: "done" | "skipped" | "todo"): AppState {
  if (!state.program || state.program.status !== "active") return state;
  const number = programDayNumber(state.program.startDate, today);
  if (number < 1 || number > 66) return state;
  const habit = state.habits.find((item) => item.id === habitId);
  if (!habit) return state;
  let day = ensureDay(state.habits, state.days, today, state.program.startDate);
  if (!day.dueIds.includes(habitId) && desired !== "todo") return state;
  const current = day.tasks[habitId] ?? blankTask();
  if (current.status === desired) return state;
  if (desired === "skipped" && current.status === "done") return state;
  let desiredXp = 0;
  if (desired === "done") desiredXp = xpForDifficulty(habit.difficulty);
  if (desired === "skipped" && state.program.hardMode) desiredXp = -Math.max(5, Math.round(xpForDifficulty(habit.difficulty) / 2));
  const applied = applyXp(state.xp, current.xpDelta, desiredXp);
  day = {
    ...day,
    tasks: {
      ...day.tasks,
      [habitId]: {
        status: desired,
        xpDelta: desired === "todo" ? 0 : applied.xpDelta,
        at: desired === "todo" ? undefined : new Date().toISOString(),
      },
    },
  };
  let next: AppState = { ...state, xp: applied.xp };
  if (desired === "done") {
    const bumped = bumpStreak(next, day);
    next = bumped.state;
    day = bumped.day;
  } else {
    const rewound = rewindStreak(next, day);
    next = rewound.state;
    day = rewound.day;
  }
  return { ...next, days: { ...next.days, [today]: day } };
}

export function isAppState(value: unknown): value is AppState {
  return migrateState(value) !== null;
}

export function reduce(state: AppState, action: Action): AppState {
  if (action.type === "IMPORT") return migrateState(action.state) ?? state;
  if (action.type === "DISMISS_CELEBRATION") {
    return {
      ...state,
      pendingCelebration: null,
      celebratedLevel: levelForXp(state.xp),
      celebratedStage: currentStage(state, action.today).id,
    };
  }
  if (action.type === "DISMISS_NOTICE") return { ...state, notice: null };
  if (action.type === "DISMISS_MOTIVATION") return { ...state, motivationDate: action.today };

  let draft = state;
  switch (action.type) {
    case "TICK":
      draft = touchToday(processMisses(state, action.today), action.today);
      break;
    case "ONBOARD": {
      const profile: Profile = {
        name: "Owen",
        glutenFree: true,
        unit: action.profile.unit ?? "lb",
        goals: action.profile.goals,
        archetype: action.profile.archetype,
        workoutDays: orderDays(action.profile.workoutDays),
        sessionMinutes: action.profile.sessionMinutes,
        baseline: action.profile.baseline,
      };
      const habits = generateHabits(profile);
      const program = {
        id: uid(),
        cycle: 1,
        archetype: profile.archetype,
        goals: profile.goals,
        startDate: action.today,
        hardMode: false,
        hardSkipAvailable: true,
        status: "active" as const,
        lastResolvedDate: addDays(action.today, -1),
      };
      const day = ensureDay(habits, {}, action.today, action.today);
      draft = {
        ...state,
        onboarded: true,
        profile,
        program,
        habits,
        days: { [action.today]: day },
        streak: 0,
        celebratedLevel: levelForXp(state.xp),
        celebratedStage: stagesFor(profile.archetype)[0].id,
        motivationDate: null,
        exercises: state.exercises.length ? state.exercises : STARTER_EXERCISES.map((exercise) => ({ ...exercise })),
        stretches: state.stretches.length ? state.stretches : cloneStretches(),
        routines: state.routines.length ? state.routines : cloneRoutines(),
      };
      break;
    }
    case "COMPLETE":
      draft = mutateTask(state, action.today, action.habitId, "done");
      break;
    case "SKIP":
      draft = mutateTask(state, action.today, action.habitId, "skipped");
      break;
    case "UNDO":
      draft = mutateTask(state, action.today, action.habitId, "todo");
      break;
    case "ADD_HABIT":
      if (locked(state)) return state;
      draft = { ...state, habits: [...state.habits, action.habit] };
      break;
    case "UPDATE_HABIT":
      if (locked(state)) return state;
      draft = { ...state, habits: state.habits.map((habit) => (habit.id === action.habit.id ? action.habit : habit)) };
      break;
    case "DELETE_HABIT":
      if (locked(state)) return state;
      draft = { ...state, habits: state.habits.filter((habit) => habit.id !== action.id) };
      break;
    case "SET_HARD":
      if (!state.program) return state;
      draft = { ...state, program: { ...state.program, hardMode: action.on } };
      break;
    case "SET_UNIT":
      if (!state.profile) return state;
      draft = { ...state, profile: { ...state.profile, unit: action.unit } };
      break;
    case "JOURNAL": {
      if (!state.program) return state;
      const day = ensureDay(state.habits, state.days, action.today, state.program.startDate);
      draft = {
        ...state,
        days: {
          ...state.days,
          [action.today]: {
            ...day,
            mood: action.mood ?? day.mood,
            journal: action.text ?? day.journal,
          },
        },
      };
      break;
    }
    case "FOCUS_DONE": {
      const same = state.focusDate === action.today;
      draft = { ...state, focusDate: action.today, focusCount: (same ? state.focusCount : 0) + 1 };
      break;
    }
    case "ADD_EXERCISE": {
      const exists = state.exercises.some((exercise) => exercise.name.toLowerCase() === action.exercise.name.toLowerCase());
      if (exists) return state;
      draft = { ...state, exercises: [...state.exercises, action.exercise] };
      break;
    }
    case "FINISH_WORKOUT": {
      const session: WorkoutSession = { ...action.session, pr: detectsPr(state.workouts, action.session) };
      draft = { ...state, workouts: [...state.workouts, session] };
      if (action.habitId) draft = mutateTask(draft, action.today, action.habitId, "done");
      break;
    }
    case "DELETE_WORKOUT":
      draft = { ...state, workouts: state.workouts.filter((session) => session.id !== action.id) };
      break;
    case "ADD_STRETCH": {
      const name = action.stretch.name.trim();
      if (!name) return state;
      const exists = state.stretches.some((stretch) => stretch.name.toLowerCase() === name.toLowerCase());
      if (exists) return state;
      const stretch: Stretch = {
        ...action.stretch,
        name,
        area: action.stretch.area.trim() || "Full body",
        cue: action.stretch.cue.trim(),
        defaultSeconds: clampInt(action.stretch.defaultSeconds, 5, 300, 30),
        perSide: Boolean(action.stretch.perSide),
        custom: true,
      };
      draft = { ...state, stretches: [...state.stretches, stretch] };
      break;
    }
    case "FINISH_MOBILITY": {
      const stretches = action.session.stretches
        .filter((item) => item.seconds > 0 && item.name.trim())
        .map((item) => normalizeLoggedStretch(item));
      if (!stretches.length) return state;
      const session: MobilitySession = { ...action.session, name: action.session.name.trim() || "Mobility", stretches };
      draft = { ...state, mobilitySessions: [...state.mobilitySessions, session] };
      if (action.habitId) draft = mutateTask(draft, action.today, action.habitId, "done");
      break;
    }
    case "DELETE_MOBILITY":
      draft = { ...state, mobilitySessions: state.mobilitySessions.filter((session) => session.id !== action.id) };
      break;
    case "UPDATE_ROUTINE": {
      const routine = normalizeRoutine(action.routine);
      if (!routine || !state.routines.some((item) => item.id === routine.id)) return state;
      draft = { ...state, routines: state.routines.map((item) => (item.id === routine.id ? routine : item)) };
      break;
    }
    case "SET_MOBILITY_REST":
      draft = { ...state, mobilityRestSeconds: clampInt(action.seconds, 0, 60, 8) };
      break;
    case "RESTART":
      draft = beginCycle(state, action.today, action.reason, {
        regenerate: action.regenerate,
        archetype: action.archetype,
        notice:
          action.reason === "archetype-change"
            ? { title: "New target", body: "The program rebuilt around the physique you picked. Day 1 starts today." }
            : undefined,
      });
      break;
    default:
      break;
  }

  if (draft === state) return after(state, state, action.today);
  if (action.type === "ADD_HABIT" || action.type === "UPDATE_HABIT" || action.type === "DELETE_HABIT" || action.type === "ONBOARD" || action.type === "RESTART") {
    draft = touchToday(draft, action.today);
  }
  return after(state, draft, action.today);
}

export function achievementList(state: AppState): { id: string; name: string; desc: string; unlockedAt?: string }[] {
  return ACHIEVEMENTS.map((item) => ({ ...item, unlockedAt: state.achievements[item.id] }));
}

export function emptyWorkoutSet(): WorkoutSet {
  return { id: uid(), weight: 0, reps: 0, done: false };
}
