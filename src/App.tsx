import { useEffect, useRef, useState } from "react";
import { Aura, BottomNav, Modal } from "./components";
import { ACHIEVEMENTS } from "./data";
import { currentStage, quoteFor, stagesFor } from "./logic";
import { Journal } from "./screens/Journal";
import { Home } from "./screens/Home";
import { Onboarding } from "./screens/Onboarding";
import { Settings } from "./screens/Settings";
import { Stats } from "./screens/Stats";
import { Tools } from "./screens/Tools";
import { FuelGuide, Transform } from "./screens/Transform";
import { MobilityScreen, StretchScreen } from "./screens/Mobility";
import { ExerciseScreen, WorkoutScreen } from "./screens/Workout";
import { useApp } from "./store";
import type { MainTab, View } from "./view";

export function App() {
  const { ready, state } = useApp();
  if (!ready) return <div className="boot">Forge 66</div>;
  if (!state.onboarded || !state.profile || !state.program) return <Onboarding />;
  return <Shell />;
}

function Shell() {
  const { state, today } = useApp();
  const [view, setView] = useState<View>({ name: "home" });
  const profile = state.profile;
  const program = state.program;
  if (!profile || !program) return null;

  const tab: MainTab =
    view.name === "workout" || view.name === "exercise" || view.name === "mobility" || view.name === "stretch" ? "tools" : view.name === "transform" ? "stats" : view.name === "fuel" ? "settings" : view.name;
  const stage = currentStage(state, today);

  return (
    <div className={`app theme-${profile.archetype}`} data-stage={stage.tone} data-testid="app-ready">
      <main>
        {view.name === "home" && (
          <Home
            onLog={(habitId) => setView({ name: "workout", habitId })}
            onMobility={(habitId) => setView({ name: "mobility", habitId })}
            onTransform={() => setView({ name: "transform" })}
          />
        )}
        {view.name === "stats" && <Stats onTransform={() => setView({ name: "transform" })} />}
        {view.name === "journal" && <Journal />}
        {view.name === "tools" && <Tools onWorkout={() => setView({ name: "workout" })} onMobility={() => setView({ name: "mobility" })} />}
        {view.name === "settings" && <Settings onFuel={() => setView({ name: "fuel" })} onTransform={() => setView({ name: "transform" })} />}
        {view.name === "workout" && (
          <WorkoutScreen habitId={view.habitId} onBack={() => setView({ name: "home" })} onOpenExercise={(id) => setView({ name: "exercise", id })} />
        )}
        {view.name === "exercise" && <ExerciseScreen id={view.id} onBack={() => setView({ name: "workout" })} />}
        {view.name === "mobility" && (
          <MobilityScreen
            habitId={view.habitId}
            onBack={() => setView(view.habitId ? { name: "home" } : { name: "tools" })}
            onOpenStretch={(id) => setView({ name: "stretch", id, habitId: view.habitId })}
          />
        )}
        {view.name === "stretch" && <StretchScreen id={view.id} onBack={() => setView({ name: "mobility", habitId: view.habitId })} />}
        {view.name === "transform" && <Transform onBack={() => setView({ name: "stats" })} />}
        {view.name === "fuel" && <FuelGuide onBack={() => setView({ name: "settings" })} />}
      </main>
      <BottomNav
        current={tab}
        onChange={(name) => {
          switch (name) {
            case "home":
              setView({ name: "home" });
              break;
            case "stats":
              setView({ name: "stats" });
              break;
            case "journal":
              setView({ name: "journal" });
              break;
            case "tools":
              setView({ name: "tools" });
              break;
            case "settings":
              setView({ name: "settings" });
              break;
          }
        }}
      />
      <Overlays />
    </div>
  );
}

function Overlays() {
  const { state, dispatch, media, today } = useApp();
  const [badge, setBadge] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    const ids = Object.keys(state.achievements);
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const fresh = ids.filter((id) => !seen.current?.has(id));
    for (const id of ids) seen.current.add(id);
    if (!fresh[0]) return;
    const def = ACHIEVEMENTS.find((item) => item.id === fresh[0]);
    setBadge(def?.name ?? "Achievement");
  }, [state.achievements]);

  useEffect(() => {
    if (!badge) return;
    const id = window.setTimeout(() => setBadge(null), 2200);
    return () => window.clearTimeout(id);
  }, [badge]);

  const celebration = state.pendingCelebration;
  const stageList = state.profile ? stagesFor(state.profile.archetype) : [];
  const stage = celebration
    ? stageList.find((item) => item.id === (celebration.stageId ?? currentStage(state, today).id)) ?? stageList[0]
    : undefined;
  const quote = quoteFor(today);

  return (
    <>
      {celebration && stage && (
        <div className="modal-back">
          <div
            className="modal levelup"
            role="dialog"
            aria-label="Level up"
            style={media.background ? { backgroundImage: `linear-gradient(rgba(10,12,18,.84), rgba(10,12,18,.94)), url(${media.background})`, backgroundSize: "cover" } : undefined}
          >
            {media.avatar && <img className="avatar float-avatar" src={media.avatar} alt="" />}
            <Aura tone={stage.tone} image={media.stages[stage.id]} letter={stage.name.slice(0, 1)} />
            <p className="kicker">{celebration.kind === "stage" ? "New form" : "Level up"}</p>
            <h2 className="num">Level {celebration.level}</h2>
            {celebration.stageId && <p className="stage-name">{stage.name}</p>}
            <p className="muted">{stage.blurb}</p>
            <button type="button" className="btn" onClick={() => dispatch({ type: "DISMISS_CELEBRATION", today })}>
              Continue
            </button>
          </div>
        </div>
      )}
      {!celebration && state.notice && (
        <Modal title={state.notice.title}>
          <h2>{state.notice.title}</h2>
          <p>{state.notice.body}</p>
          <button type="button" className="btn" onClick={() => dispatch({ type: "DISMISS_NOTICE", today })}>
            OK
          </button>
        </Modal>
      )}
      {!celebration && !state.notice && state.motivationDate !== today && (
        <Modal title="Today">
          <p className="kicker" data-testid="motivation">
            {quote.category}
          </p>
          <h2>{quote.text}</h2>
          <button type="button" className="btn" data-testid="dismiss-motivation" onClick={() => dispatch({ type: "DISMISS_MOTIVATION", today })}>
            Let's go
          </button>
        </Modal>
      )}
      {!celebration && badge && (
        <div className="toast" role="status">
          Achievement · {badge}
        </div>
      )}
    </>
  );
}
