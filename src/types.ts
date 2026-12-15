export type Goal = "strength" | "fat-loss" | "endurance" | "consistency";
export type Archetype = "goku" | "lean" | "powerlifter" | "runner";
export type Difficulty = "easy" | "medium" | "hard" | "elite";
export type HabitCategory = "workout" | "conditioning" | "nutrition" | "recovery" | "mind";
export type Unit = "lb" | "kg";
export type TaskStatus = "todo" | "done" | "skipped";

export type Frequency =
  | { kind: "daily" }
  | { kind: "weekdays"; days: number[] }
  | { kind: "weekly"; times: number };

export interface Habit {
  id: string;
  name: string;
  detail: string;
  icon: string;
  difficulty: Difficulty;
  frequency: Frequency;
  category: HabitCategory;
  workout: boolean;
  focusLifts: string[];
  createdAt: string;
}

export interface TaskState {
  status: TaskStatus;
  /** Net XP this task currently contributes. Negative for a hard-mode skip. */
  xpDelta: number;
  at?: string;
}

export interface DayRecord {
  date: string;
  programDay: number;
  dueIds: string[];
  tasks: Record<string, TaskState>;
  mood?: 1 | 2 | 3 | 4 | 5;
  journal?: string;
  streakCounted: boolean;
  skipDayUsed: boolean;
  missed?: boolean;
}

export interface Program {
  id: string;
  cycle: number;
  archetype: Archetype;
  goals: Goal[];
  startDate: string;
  hardMode: boolean;
  hardSkipAvailable: boolean;
  status: "active" | "completed";
  lastResolvedDate: string;
}

export interface Profile {
  name: string;
  goals: Goal[];
  archetype: Archetype;
  workoutDays: number[];
  sessionMinutes: number;
  baseline: string[];
  unit: Unit;
  glutenFree: true;
}

export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  custom?: boolean;
}

export interface Stretch {
  id: string;
  name: string;
  area: string;
  cue: string;
  defaultSeconds: number;
  perSide: boolean;
  custom?: boolean;
}

export interface RoutineStretch {
  stretchId: string;
  seconds: number;
  sides: number;
}

export interface MobilityRoutine {
  id: string;
  name: string;
  blurb: string;
  stretches: RoutineStretch[];
}

export interface MobilityStretchLog {
  stretchId: string;
  name: string;
  seconds: number;
  sides: number;
  perSide: boolean;
}

export interface MobilitySession {
  id: string;
  date: string;
  name: string;
  stretches: MobilityStretchLog[];
  habitId?: string;
  finishedAt: string;
}

export interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  done: boolean;
}

export interface SessionExercise {
  exerciseId: string;
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  date: string;
  name: string;
  unit: Unit;
  exercises: SessionExercise[];
  habitId?: string;
  finishedAt: string;
  pr: boolean;
}

export type ArchiveReason = "completed" | "restart" | "hard-reset" | "archetype-change";

export interface ArchivedCycle {
  id: string;
  cycle: number;
  archetype: Archetype;
  startDate: string;
  endDate: string;
  reason: ArchiveReason;
  daysMet: number;
  bestStreak: number;
}

export interface Notice {
  title: string;
  body: string;
}

export interface Celebration {
  kind: "level" | "stage" | "both";
  level: number;
  stageId?: string;
}

export interface AppState {
  version: 2;
  onboarded: boolean;
  profile: Profile | null;
  program: Program | null;
  habits: Habit[];
  days: Record<string, DayRecord>;
  xp: number;
  streak: number;
  bestStreak: number;
  achievements: Record<string, string>;
  exercises: Exercise[];
  workouts: WorkoutSession[];
  stretches: Stretch[];
  mobilitySessions: MobilitySession[];
  routines: MobilityRoutine[];
  /** Seconds of rest between stretches in the guided timer. */
  mobilityRestSeconds: number;
  focusDate: string;
  focusCount: number;
  motivationDate: string | null;
  celebratedLevel: number;
  celebratedStage: string;
  archives: ArchivedCycle[];
  pendingCelebration: Celebration | null;
  notice: Notice | null;
}

export interface StageDef {
  id: string;
  name: string;
  blurb: string;
  day: number;
  level: number;
  streak: number;
  finale: boolean;
  tone: "base" | "ssj" | "ssj2" | "ssj3" | "ssg" | "ui";
}

export interface MediaLibrary {
  avatar?: string;
  background?: string;
  stages: Record<string, string>;
}
