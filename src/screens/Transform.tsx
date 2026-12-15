import { Aura, BackButton, ImageButton } from "../components";
import { FUEL_SECTIONS } from "../data";
import { levelProgress, powerLabel, stageProgress, stagesFor } from "../logic";
import { useApp } from "../store";

export function Transform({ onBack }: { onBack: () => void }) {
  const { state, media, setMedia, today } = useApp();
  const archetype = state.profile?.archetype ?? "goku";
  const stages = stagesFor(archetype);
  const progress = stageProgress(state, today);
  const level = levelProgress(state.xp);
  const currentImage = media.stages[progress.current.id];
  const background = media.background
    ? { backgroundImage: `linear-gradient(rgba(9,10,16,.78), rgba(9,10,16,.92)), url(${media.background})` }
    : undefined;

  const setStage = (id: string, url: string | null) => {
    const next = { ...media.stages };
    if (url) next[id] = url;
    else delete next[id];
    setMedia({ ...media, stages: next });
  };

  return (
    <div className="screen transform" style={background}>
      <BackButton label="Stats" onBack={onBack} />
      <header className="page-head center-copy">
        <p className="kicker">{powerLabel(archetype)} {state.xp} · level {level.level}</p>
        <h1>{progress.current.name}</h1>
      </header>
      <Aura tone={progress.current.tone} image={currentImage} letter={progress.current.name.slice(0, 1)} />
      {media.avatar && <img className="avatar float-avatar" src={media.avatar} alt="" />}
      <p className="lede center-copy">{progress.current.blurb}</p>
      {progress.next ? (
        <p className="muted center-copy">Next form, {progress.next.name}, at the first of: {progress.hints.join(", ") || "keep going"}.</p>
      ) : (
        <p className="muted center-copy">Final form. This cycle is at the top.</p>
      )}
      <section className="card">
        <h2>Your images</h2>
        <p className="muted">Optional. Photos stay on this device and in exported backups. With nothing uploaded, the aura stays.</p>
        <div className="upload-row">
          <div>
            <strong>Avatar</strong>
            <ImageButton label={media.avatar ? "Replace avatar" : "Upload avatar"} onPick={(url) => setMedia({ ...media, avatar: url })} />
            {media.avatar && (
              <button
                type="button"
                className="btn small ghost"
                onClick={() => {
                  const next = { ...media };
                  delete next.avatar;
                  setMedia(next);
                }}
              >
                Remove
              </button>
            )}
          </div>
          <div>
            <strong>Background</strong>
            <ImageButton label={media.background ? "Replace background" : "Upload background"} onPick={(url) => setMedia({ ...media, background: url })} />
            {media.background && (
              <button
                type="button"
                className="btn small ghost"
                onClick={() => {
                  const next = { ...media };
                  delete next.background;
                  setMedia(next);
                }}
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </section>
      <div className="stack">
        {stages.map((stage, index) => {
          const currentIndex = stages.findIndex((item) => item.id === progress.current.id);
          const unlocked = index <= currentIndex;
          const image = media.stages[stage.id];
          return (
            <article key={stage.id} className={unlocked ? "card stage-row" : "card stage-row locked"}>
              <div className="stage-thumb">
                {image ? <img src={image} alt="" /> : <Aura tone={stage.tone} letter={stage.name.slice(0, 1)} />}
              </div>
              <div>
                <strong>{stage.name}</strong>
                <p className="muted">{unlocked ? stage.blurb : progress.hints.length && index === currentIndex + 1 ? `Locked · ${progress.hints.join(" or ")}` : "Locked"}</p>
                <ImageButton label={image ? "Replace photo" : "Upload photo"} onPick={(url) => setStage(stage.id, url)} />
                {image && (
                  <button type="button" className="btn small ghost" onClick={() => setStage(stage.id, null)}>
                    Remove photo
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function FuelGuide({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen">
      <BackButton label="Settings" onBack={onBack} />
      <header className="page-head">
        <p className="kicker">Gluten-free</p>
        <h1>Fuel guide</h1>
      </header>
      {FUEL_SECTIONS.map((section) => (
        <section key={section.title} className="card">
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </section>
      ))}
    </div>
  );
}
