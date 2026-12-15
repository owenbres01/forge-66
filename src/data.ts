import type { Archetype, Difficulty, Exercise, Goal, HabitCategory, MobilityRoutine, Stretch } from "./types";

export const GOALS: { id: Goal; title: string; detail: string }[] = [
  { id: "strength", title: "Strength", detail: "Heavier main lifts and more muscle." },
  { id: "fat-loss", title: "Fat loss", detail: "Leaner waist, steps, and clean meals." },
  { id: "endurance", title: "Endurance", detail: "A bigger engine and easier breathing." },
  { id: "consistency", title: "Consistency", detail: "Show up. Keep the streak alive." },
];

export const ARCHETYPE_CARDS: {
  id: Archetype;
  title: string;
  kicker: string;
  points: string[];
  flagship?: boolean;
}[] = [
  {
    id: "goku",
    title: "Goku",
    kicker: "Saiyan build",
    flagship: true,
    points: [
      "Broad shoulders, big chest and arms",
      "V-taper, lean visible abs",
      "Athletic and powerful",
    ],
  },
  {
    id: "lean",
    title: "Lean athletic",
    kicker: "Fast muscle",
    points: ["Balanced strength", "Higher steps", "Looks quick, not bulky"],
  },
  {
    id: "powerlifter",
    title: "Powerlifter",
    kicker: "The big three",
    points: ["Squat, bench, deadlift", "Thick and recovered", "Accessories that support the lifts"],
  },
  {
    id: "runner",
    title: "Runner",
    kicker: "Engine first",
    points: ["Easy miles, tempo, long run", "Strength that keeps you healthy", "Gluten-free carbs that digest"],
  },
];

export const BASELINES: { id: string; label: string }[] = [
  { id: "lifts", label: "I already lift a couple times a week" },
  { id: "protein", label: "Protein is mostly dialed" },
  { id: "steps", label: "I walk most days" },
  { id: "sleep", label: "Sleep is usually 7+ hours" },
  { id: "water", label: "I already drink enough water" },
  { id: "mobility", label: "I stretch or move well" },
];

export const SESSION_CHOICES = [30, 45, 60, 75];

export interface HabitTemplate {
  key: string;
  name: string;
  detail: string;
  icon: string;
  difficulty: Difficulty;
  category: HabitCategory;
  workout?: boolean;
  focusLifts?: string[];
}

export const TRAINING: Record<Archetype, Record<string, HabitTemplate>> = {
  goku: {
    push: {
      key: "push",
      name: "Gravity Chamber Push",
      icon: "🔥",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Bench Press", "Overhead Press", "Dip"],
      detail:
        "Chest, shoulders, and triceps. Log every working set. Beat the last top set by a rep or 2.5–5 lb.",
    },
    pull: {
      key: "pull",
      name: "V-Taper Pull",
      icon: "🪝",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Pull-Up", "Barbell Row", "Lat Pulldown"],
      detail: "Back, lats, and biceps. Pull-ups or pulldowns, a row, then arms. Add a rep before you add load.",
    },
    legs: {
      key: "legs",
      name: "Foundation Legs",
      icon: "🦵",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Back Squat", "Romanian Deadlift", "Calf Raise"],
      detail: "Squat, hinge, and calves so the build stays athletic instead of top-heavy.",
    },
    shoulders: {
      key: "shoulders",
      name: "Shoulder Forge",
      icon: "💎",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Overhead Press", "Lateral Raise", "Rear Delt Fly"],
      detail: "Overhead press, lateral raises, and rear delts. This is the width day.",
    },
    arms: {
      key: "arms",
      name: "Arm & Ab Protocol",
      icon: "💪",
      difficulty: "medium",
      category: "workout",
      workout: true,
      focusLifts: ["Barbell Curl", "Tricep Pushdown", "Hanging Leg Raise"],
      detail: "Curls, extensions, and a short ab circuit. Stop one rep before form breaks.",
    },
    cond: {
      key: "cond",
      name: "Overdrive Conditioning",
      icon: "⚡",
      difficulty: "medium",
      category: "conditioning",
      workout: true,
      focusLifts: ["Bike Sprint", "Kettlebell Swing"],
      detail: "20–30 hard minutes on a bike, rower, or hill, then a short core finisher.",
    },
    core: {
      key: "core",
      name: "Core Circuit",
      icon: "🌀",
      difficulty: "medium",
      category: "workout",
      workout: true,
      focusLifts: ["Hanging Leg Raise", "Ab Wheel", "Plank"],
      detail: "10–15 minutes: leg raises, ab wheel or dead bugs, and a plank.",
    },
  },
  lean: {
    "full-a": {
      key: "full-a",
      name: "Full Body A",
      icon: "🏋️",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Back Squat", "Bench Press", "Barbell Row"],
      detail: "Squat, press, and row. Leave two reps in reserve and write the weights down.",
    },
    "full-b": {
      key: "full-b",
      name: "Full Body B",
      icon: "🏋️",
      difficulty: "hard",
      category: "workout",
      workout: true,
      focusLifts: ["Romanian Deadlift", "Overhead Press", "Pull-Up"],
      detail: "Hinge, overhead press, and a pull. Beat last session by a rep or a little weight.",
    },
    zone2: {
      key: "zone2",
      name: "Zone 2 Session",
      icon: "🫀",
      difficulty: "medium",
      category: "conditioning",
      workout: true,
      focusLifts: ["Bike Sprint"],
      detail: "30–40 easy minutes. You should be able to talk in short sentences.",
    },
    intervals: {
      key: "intervals",
      name: "Athletic Intervals",
      icon: "⚡",
      difficulty: "medium",
      category: "conditioning",
      workout: true,
      focusLifts: ["Kettlebell Swing", "Bike Sprint"],
      detail: "8–12 short hard efforts with full rest. Stop while the form is still sharp.",
    },
  },
  powerlifter: {
    squat: {
      key: "squat",
      name: "Squat Day",
      icon: "🧱",
      difficulty: "elite",
      category: "workout",
      workout: true,
      focusLifts: ["Back Squat", "Leg Press", "Calf Raise"],
      detail: "Work up to a heavy squat, then a couple of backoff sets. Log every top set.",
    },
    bench: {
      key: "bench",
      name: "Bench Day",
      icon: "🛏️",
      difficulty: "elite",
      category: "workout",
      workout: true,
      focusLifts: ["Bench Press", "Overhead Press", "Tricep Pushdown"],
      detail: "Bench first. Add a rep on the top set before you chase a new max.",
    },
    dead: {
      key: "dead",
      name: "Deadlift Day",
      icon: "⛓️",
      difficulty: "elite",
      category: "workout",
      workout: true,
      focusLifts: ["Deadlift", "Romanian Deadlift", "Barbell Row"],
      detail: "Deadlift, a hinge accessory, and a row. Brace, then pull.",
    },
    accessory: {
      key: "accessory",
      name: "Accessory Day",
      icon: "🔧",
      difficulty: "medium",
      category: "workout",
      workout: true,
      focusLifts: ["Hip Thrust", "Face Pull", "Hammer Curl"],
      detail: "Upper back, arms, and hips. Nothing should wreck the next heavy day.",
    },
  },
  runner: {
    easy: {
      key: "easy",
      name: "Easy Run",
      icon: "👟",
      difficulty: "medium",
      category: "conditioning",
      workout: true,
      focusLifts: ["Bike Sprint"],
      detail: "Conversational pace. Log it as a session (use distance in the notes of the name if you like).",
    },
    tempo: {
      key: "tempo",
      name: "Tempo Run",
      icon: "⏱️",
      difficulty: "hard",
      category: "conditioning",
      workout: true,
      focusLifts: ["Bike Sprint"],
      detail: "A steady hard block in the middle of an easy run. Smooth, not a sprint.",
    },
    long: {
      key: "long",
      name: "Long Run",
      icon: "🛤️",
      difficulty: "hard",
      category: "conditioning",
      workout: true,
      focusLifts: ["Bike Sprint"],
      detail: "The longest easy run of the week. Fuel with rice, potatoes, or fruit — gluten-free.",
    },
    strength: {
      key: "strength",
      name: "Runner Strength",
      icon: "🦵",
      difficulty: "medium",
      category: "workout",
      workout: true,
      focusLifts: ["Back Squat", "Romanian Deadlift", "Calf Raise"],
      detail: "Squat pattern, single-leg work, and calves. Leave the legs able to run tomorrow.",
    },
  },
};

export const SPLITS: Record<Archetype, string[][]> = {
  goku: [
    [],
    ["push"],
    ["push", "pull"],
    ["push", "pull", "cond"],
    ["push", "pull", "shoulders", "cond"],
    ["push", "pull", "legs", "shoulders", "arms"],
    ["push", "pull", "legs", "shoulders", "arms", "cond"],
    ["push", "pull", "legs", "shoulders", "arms", "cond", "core"],
  ],
  lean: [
    [],
    ["full-a"],
    ["full-a", "zone2"],
    ["full-a", "full-b", "zone2"],
    ["full-a", "zone2", "full-b", "intervals"],
    ["full-a", "zone2", "full-b", "intervals", "full-a"],
    ["full-a", "zone2", "full-b", "intervals", "full-a", "zone2"],
    ["full-a", "zone2", "full-b", "intervals", "full-a", "zone2", "full-b"],
  ],
  powerlifter: [
    [],
    ["squat"],
    ["squat", "bench"],
    ["squat", "bench", "dead"],
    ["squat", "bench", "dead", "accessory"],
    ["squat", "bench", "dead", "accessory", "bench"],
    ["squat", "bench", "dead", "accessory", "squat", "bench"],
    ["squat", "bench", "dead", "accessory", "squat", "bench", "dead"],
  ],
  runner: [
    [],
    ["easy"],
    ["easy", "strength"],
    ["easy", "tempo", "long"],
    ["easy", "strength", "tempo", "long"],
    ["easy", "tempo", "easy", "strength", "long"],
    ["easy", "tempo", "easy", "strength", "easy", "long"],
    ["easy", "tempo", "easy", "strength", "easy", "long", "easy"],
  ],
};

type HabitTone = "base" | "ssj" | "ssj2" | "ssj3" | "ssg" | "ui";

const GATES: { day: number; level: number; streak: number; finale: boolean; tone: HabitTone }[] = [
  { day: 1, level: 1, streak: 0, finale: false, tone: "base" },
  { day: 8, level: 4, streak: 7, finale: false, tone: "ssj" },
  { day: 15, level: 7, streak: 14, finale: false, tone: "ssj2" },
  { day: 22, level: 10, streak: 21, finale: false, tone: "ssj3" },
  { day: 40, level: 13, streak: 30, finale: false, tone: "ssg" },
  { day: 66, level: 99, streak: 99, finale: true, tone: "ui" },
];

const STAGE_COPY: Record<Archetype, { id: string; name: string; blurb: string }[]> = {
  goku: [
    { id: "goku-base", name: "Base Form", blurb: "Training starts. Shoulders, chest, back, and daily fuel." },
    { id: "goku-ssj", name: "Super Saiyan", blurb: "The first transformation. The split should feel like yours." },
    { id: "goku-ssj2", name: "SSJ2", blurb: "Sharper sessions. Add weight or a rep on the main lifts." },
    { id: "goku-ssj3", name: "SSJ3", blurb: "A longer arc. Conditioning and abs stay in the program." },
    { id: "goku-ssg", name: "Super Saiyan God", blurb: "Lean power. The standard is visible, and the food stays gluten-free." },
    { id: "goku-ui", name: "Ultra Instinct", blurb: "Day 66. The cycle is complete." },
  ],
  lean: [
    { id: "lean-base", name: "Foundation", blurb: "Show up. Strength and steps." },
    { id: "lean-ssj", name: "Athletic", blurb: "A week of proof that the plan fits." },
    { id: "lean-ssj2", name: "Defined", blurb: "Work capacity is climbing." },
    { id: "lean-ssj3", name: "Sharp", blurb: "Muscle, posture, and easier breathing." },
    { id: "lean-ssg", name: "Peak", blurb: "Lean and ready." },
    { id: "lean-ui", name: "Complete", blurb: "Day 66. Hold the standard." },
  ],
  powerlifter: [
    { id: "power-base", name: "Open the Bar", blurb: "Learn the groove and log the sets." },
    { id: "power-ssj", name: "Base Strength", blurb: "The big three have a rhythm." },
    { id: "power-ssj2", name: "Intermediate", blurb: "Top sets are moving." },
    { id: "power-ssj3", name: "Heavy", blurb: "Recovery is part of the program." },
    { id: "power-ssg", name: "Advanced", blurb: "Load is serious. Form stays boring." },
    { id: "power-ui", name: "Max Cycle", blurb: "Day 66. Close the block." },
  ],
  runner: [
    { id: "run-base", name: "Base Miles", blurb: "Easy work first." },
    { id: "run-ssj", name: "Aerobic", blurb: "The easy days feel easier." },
    { id: "run-ssj2", name: "Tempo", blurb: "You can hold a harder pace." },
    { id: "run-ssj3", name: "Durable", blurb: "Long runs and strength coexist." },
    { id: "run-ssg", name: "Race Fit", blurb: "The engine is the point." },
    { id: "run-ui", name: "Finish", blurb: "Day 66. Bank the fitness." },
  ],
};

export function stageCatalog(archetype: Archetype) {
  return STAGE_COPY[archetype].map((copy, i) => ({
    ...copy,
    day: GATES[i].day,
    level: GATES[i].level,
    streak: GATES[i].streak,
    finale: GATES[i].finale,
    tone: GATES[i].tone,
  }));
}

export const QUOTES: Record<string, string[]> = {
  Discipline: [
    "You don't need a mood. You need the next rep.",
    "Standards are quiet. Keep them anyway.",
    "The day counts when you do the work, not when you feel ready.",
    "Leave the negotiation for after the session.",
    "Small promises, kept daily, beat a perfect plan.",
    "Show up before you edit the plan.",
  ],
  Strength: [
    "Add a rep before you add a story.",
    "Strong is built in ordinary sessions.",
    "Own the weight you chose.",
    "Progress is a heavier top set or a cleaner one.",
    "Shoulders back. Brace. Then lift.",
    "Power is practice that got heavier.",
  ],
  Focus: [
    "One set. Then the next.",
    "Put the phone down until the session is logged.",
    "The timer is the boundary. Stay inside it.",
    "Finish the rep you're in.",
    "Attention is a muscle. Train it on purpose.",
    "Deep work is just not leaving early.",
  ],
  Confidence: [
    "Evidence beats hype. Log the set.",
    "You are allowed to look like someone who trains.",
    "Confidence is a streak you can verify.",
    "Stand like the work already happened, then do it.",
    "A calm standard is louder than a speech.",
    "Trust the days you refused to skip.",
  ],
};

export const ACHIEVEMENTS: { id: string; name: string; desc: string }[] = [
  { id: "first-quest", name: "First Quest", desc: "Complete one quest." },
  { id: "perfect-day", name: "Clean Sweep", desc: "Finish every quest on a day." },
  { id: "streak-7", name: "7-Day Flame", desc: "Reach a 7-day streak." },
  { id: "streak-14", name: "14-Day Flame", desc: "Reach a 14-day streak." },
  { id: "streak-21", name: "21-Day Flame", desc: "Reach a 21-day streak." },
  { id: "streak-30", name: "30-Day Flame", desc: "Reach a 30-day streak." },
  { id: "streak-45", name: "45-Day Flame", desc: "Reach a 45-day streak." },
  { id: "streak-66", name: "66 Unbroken", desc: "Hold a 66-day streak." },
  { id: "cycle-done", name: "Cycle Closed", desc: "Finish a 66-day program." },
  { id: "first-session", name: "Logger Online", desc: "Save a workout." },
  { id: "pr", name: "Personal Record", desc: "Log a heavier top set." },
  { id: "sessions-10", name: "Ten Sessions", desc: "Log 10 workouts." },
  { id: "level-5", name: "Level 5", desc: "Reach level 5." },
  { id: "level-10", name: "Level 10", desc: "Reach level 10." },
  { id: "stage-2", name: "Second Form", desc: "Unlock the second transformation stage." },
  { id: "stage-final", name: "Final Form", desc: "Reach the day-66 stage." },
];

export const FUEL_SECTIONS: { title: string; body: string }[] = [
  {
    title: "Build the plate",
    body: "Protein, a gluten-free carb, and plants. Eggs, chicken, turkey, beef, fish, shrimp, Greek yogurt, and cottage cheese. Carbs from rice, potatoes, sweet potatoes, fruit, and certified gluten-free oats.",
  },
  {
    title: "Leave these out",
    body: "Regular bread, pasta, flour tortillas, beer, seitan, soy sauce, and most marinades. Fried foods from shared fryers, sausages, and protein bars are common surprises — read the label or skip them. Use tamari if you want a soy-sauce flavor.",
  },
  {
    title: "Around training",
    body: "Before a hard session: rice, potatoes, or fruit plus a protein you already digest well. After: the same pattern, with a bigger serving of protein. No breaded chicken, no regular wraps.",
  },
  {
    title: "A simple day",
    body: "Breakfast: eggs and potatoes. Lunch: rice, meat, and a pile of vegetables. Dinner: fish or beef, potato or rice, salad. Snack: fruit, yogurt, or nuts. Season with salt, citrus, vinegar, and herbs.",
  },
];

export const STARTER_EXERCISES: Exercise[] = [
  ["bench-press", "Bench Press", "Chest", "Barbell"],
  ["incline-db-press", "Incline Dumbbell Press", "Chest", "Dumbbell"],
  ["db-fly", "Dumbbell Fly", "Chest", "Dumbbell"],
  ["push-up", "Push-Up", "Chest", "Bodyweight"],
  ["dip", "Dip", "Chest", "Bodyweight"],
  ["overhead-press", "Overhead Press", "Shoulders", "Barbell"],
  ["db-shoulder-press", "Dumbbell Shoulder Press", "Shoulders", "Dumbbell"],
  ["lateral-raise", "Lateral Raise", "Shoulders", "Dumbbell"],
  ["rear-delt-fly", "Rear Delt Fly", "Shoulders", "Dumbbell"],
  ["face-pull", "Face Pull", "Shoulders", "Cable"],
  ["pull-up", "Pull-Up", "Back", "Bodyweight"],
  ["lat-pulldown", "Lat Pulldown", "Back", "Cable"],
  ["barbell-row", "Barbell Row", "Back", "Barbell"],
  ["db-row", "Dumbbell Row", "Back", "Dumbbell"],
  ["seated-cable-row", "Seated Cable Row", "Back", "Cable"],
  ["barbell-curl", "Barbell Curl", "Arms", "Barbell"],
  ["hammer-curl", "Hammer Curl", "Arms", "Dumbbell"],
  ["incline-curl", "Incline Dumbbell Curl", "Arms", "Dumbbell"],
  ["tricep-pushdown", "Tricep Pushdown", "Arms", "Cable"],
  ["overhead-extension", "Overhead Tricep Extension", "Arms", "Dumbbell"],
  ["back-squat", "Back Squat", "Legs", "Barbell"],
  ["front-squat", "Front Squat", "Legs", "Barbell"],
  ["romanian-deadlift", "Romanian Deadlift", "Legs", "Barbell"],
  ["deadlift", "Deadlift", "Legs", "Barbell"],
  ["leg-press", "Leg Press", "Legs", "Machine"],
  ["walking-lunge", "Walking Lunge", "Legs", "Dumbbell"],
  ["leg-curl", "Leg Curl", "Legs", "Machine"],
  ["leg-extension", "Leg Extension", "Legs", "Machine"],
  ["hip-thrust", "Hip Thrust", "Legs", "Barbell"],
  ["calf-raise", "Calf Raise", "Legs", "Machine"],
  ["hanging-leg-raise", "Hanging Leg Raise", "Core", "Bodyweight"],
  ["cable-crunch", "Cable Crunch", "Core", "Cable"],
  ["ab-wheel", "Ab Wheel", "Core", "Bodyweight"],
  ["plank", "Plank", "Core", "Bodyweight"],
  ["dead-bug", "Dead Bug", "Core", "Bodyweight"],
  ["farmer-carry", "Farmer Carry", "Full body", "Dumbbell"],
  ["kettlebell-swing", "Kettlebell Swing", "Conditioning", "Kettlebell"],
  ["bike-sprint", "Bike Sprint", "Conditioning", "Machine"],
].map(([id, name, muscle, equipment]) => ({ id, name, muscle, equipment }));

export const MUSCLES = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Core", "Conditioning", "Full body"];

export const STRETCH_AREAS = ["Spine", "Hips", "Legs", "Shoulders", "Chest", "Neck", "Ankles", "Full body"];

export const STARTER_STRETCHES: Stretch[] = [
  {
    id: "cat-cow",
    name: "Cat-Cow",
    area: "Spine",
    cue: "Start on hands and knees. Round your spine up toward the ceiling, then slowly drop the belly and lift the chest. Keep the movement smooth and match it to your breath.",
    defaultSeconds: 40,
    perSide: false,
  },
  {
    id: "childs-pose",
    name: "Child's Pose",
    area: "Hips",
    cue: "Sit your hips back toward your heels and reach your arms forward. Let the chest sink and breathe into the back of your ribs.",
    defaultSeconds: 45,
    perSide: false,
  },
  {
    id: "worlds-greatest",
    name: "World's Greatest Stretch",
    area: "Full body",
    cue: "Step into a long lunge and plant the inside hand. Rotate the other arm toward the ceiling, then bring the elbow toward the front ankle. Drop the back knee if you want the easier version.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "hip-9090",
    name: "90/90 Hip Switch",
    area: "Hips",
    cue: "Sit with both knees bent near 90 degrees, one in front of you and one out to the side. Stay tall through the chest while you hold, then the timer will have you switch legs.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "hip-flexor",
    name: "Half-Kneeling Hip Flexor",
    area: "Hips",
    cue: "Half-kneel with the back knee under the hip and gently tuck your pelvis. Shift forward until the front of the back hip stretches, without arching the lower back.",
    defaultSeconds: 40,
    perSide: true,
  },
  {
    id: "figure-4",
    name: "Figure-4 / Pigeon",
    area: "Hips",
    cue: "Lie on your back and cross one ankle over the opposite thigh, then draw that thigh in. If the hip feels easy, use a supported pigeon instead: front shin across, back leg long, hips square.",
    defaultSeconds: 40,
    perSide: true,
  },
  {
    id: "hamstring",
    name: "Hamstring Stretch",
    area: "Legs",
    cue: "Lie on your back and hold behind one thigh. Straighten that knee until the back of the leg stretches, and keep the other leg comfortable.",
    defaultSeconds: 40,
    perSide: true,
  },
  {
    id: "deep-squat",
    name: "Deep Squat Hold",
    area: "Hips",
    cue: "Sink into a deep squat with heels down if you can, knees tracking over the toes. Hold there and use your elbows to gently press the knees apart.",
    defaultSeconds: 40,
    perSide: false,
  },
  {
    id: "open-book",
    name: "Thoracic Open Book",
    area: "Spine",
    cue: "Lie on your side with knees stacked and both arms reaching forward. Open the top arm across the chest and follow the hand with your eyes. Keep the knees together.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "thread-needle",
    name: "Thread the Needle",
    area: "Spine",
    cue: "From hands and knees, slide one arm under the other until that shoulder and the side of your head rest on the floor. Breathe there, then switch.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "doorway-chest",
    name: "Doorway Chest Stretch",
    area: "Chest",
    cue: "Set both forearms on a door frame around shoulder height and step through gently until the front of the chest stretches. Keep the ribs down instead of arching.",
    defaultSeconds: 30,
    perSide: false,
  },
  {
    id: "cross-body-shoulder",
    name: "Cross-Body Shoulder Stretch",
    area: "Shoulders",
    cue: "Bring one arm across the chest and use the other hand to draw it closer. Keep that shoulder down, away from the ear.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "neck-side",
    name: "Neck Side Stretch",
    area: "Neck",
    cue: "Sit tall and tilt one ear toward the same shoulder until the opposite side of the neck stretches. Don't pull on the head, and keep the opposite shoulder heavy.",
    defaultSeconds: 20,
    perSide: true,
  },
  {
    id: "calf",
    name: "Calf Stretch",
    area: "Legs",
    cue: "Step one foot back, heel down, and lean toward a wall until the back calf stretches. Keep the back knee straight. A slight bend shifts the stretch lower.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "ankle-rocks",
    name: "Ankle Rocks",
    area: "Ankles",
    cue: "Half-kneel and rock the front knee forward over the toes, then back. Keep the heel down as long as you can and stay in a comfortable range.",
    defaultSeconds: 30,
    perSide: true,
  },
  {
    id: "couch",
    name: "Couch Stretch",
    area: "Hips",
    cue: "Kneel with the back shin up against a couch or wall and the front foot planted. Tuck the pelvis and gently squeeze the back glute until the front of that thigh stretches.",
    defaultSeconds: 40,
    perSide: true,
  },
];

export const STARTER_ROUTINES: MobilityRoutine[] = [
  {
    id: "routine-morning",
    name: "Morning 10-min Mobility",
    blurb: "A full-body reset. About ten minutes once the short rests are included.",
    stretches: [
      { stretchId: "cat-cow", seconds: 40, sides: 1 },
      { stretchId: "childs-pose", seconds: 40, sides: 1 },
      { stretchId: "worlds-greatest", seconds: 25, sides: 2 },
      { stretchId: "hip-9090", seconds: 25, sides: 2 },
      { stretchId: "hip-flexor", seconds: 30, sides: 2 },
      { stretchId: "hamstring", seconds: 30, sides: 2 },
      { stretchId: "calf", seconds: 25, sides: 2 },
      { stretchId: "deep-squat", seconds: 35, sides: 1 },
      { stretchId: "open-book", seconds: 25, sides: 2 },
      { stretchId: "doorway-chest", seconds: 30, sides: 1 },
      { stretchId: "neck-side", seconds: 20, sides: 2 },
    ],
  },
  {
    id: "routine-hips",
    name: "Hips & Lower Back",
    blurb: "Hips, hip flexors, hamstrings, and an easy position for the low back.",
    stretches: [
      { stretchId: "cat-cow", seconds: 40, sides: 1 },
      { stretchId: "childs-pose", seconds: 45, sides: 1 },
      { stretchId: "hip-9090", seconds: 30, sides: 2 },
      { stretchId: "hip-flexor", seconds: 40, sides: 2 },
      { stretchId: "figure-4", seconds: 40, sides: 2 },
      { stretchId: "hamstring", seconds: 35, sides: 2 },
      { stretchId: "couch", seconds: 35, sides: 2 },
      { stretchId: "deep-squat", seconds: 40, sides: 1 },
    ],
  },
  {
    id: "routine-upper",
    name: "Upper Body & Posture",
    blurb: "Mid-back, chest, shoulders, and neck after sitting or pressing.",
    stretches: [
      { stretchId: "cat-cow", seconds: 30, sides: 1 },
      { stretchId: "open-book", seconds: 30, sides: 2 },
      { stretchId: "thread-needle", seconds: 30, sides: 2 },
      { stretchId: "worlds-greatest", seconds: 20, sides: 2 },
      { stretchId: "doorway-chest", seconds: 40, sides: 1 },
      { stretchId: "cross-body-shoulder", seconds: 30, sides: 2 },
      { stretchId: "neck-side", seconds: 20, sides: 2 },
      { stretchId: "childs-pose", seconds: 40, sides: 1 },
    ],
  },
];

export const MOODS: { value: 1 | 2 | 3 | 4 | 5; label: string; glyph: string }[] = [
  { value: 1, label: "Drained", glyph: "◌" },
  { value: 2, label: "Low", glyph: "◔" },
  { value: 3, label: "Okay", glyph: "◑" },
  { value: 4, label: "Good", glyph: "◕" },
  { value: 5, label: "Locked in", glyph: "●" },
];
