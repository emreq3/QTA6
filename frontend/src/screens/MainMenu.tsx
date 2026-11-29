import { useEffect, useState } from "react";
import { Face, Icon, Logo } from "../art";
import { CityPanorama } from "../art/panorama";
import { Dialog } from "../components/common";
import { AVATARS, DEFAULT_NAME, MAX_NAME, avatarOf, sanitizeName, saveProfile, useProfile, type Avatar } from "../profile";
import { levelInfo, totalXp } from "../progression";
import { useSettings } from "../settings";
import { useGame } from "../store";
import { useUi } from "../ui";
import { warmOverlays } from "./lazy";

export const AvatarFace = ({ a, className }: { a: Avatar; className?: string }) => <Face label={`${a.label} avatar (illustration)`} skin={a.skin} hair={a.hair} style={a.style} glasses={a.glasses} color={a.color} accent={a.accent} className={className ?? "avatar"} />;

/** New Game: the engineer's name and avatar (cosmetic only: stored apart from the save, never read by any scientific or scoring rule). */
function NewGameDialog({ hasSave, done, onCancel, onStart }: { hasSave: boolean; done: number; onCancel: () => void; onStart: (name: string, avatar: string) => void }) {
  const current = useProfile();
  const [name, setName] = useState(current.name);
  const [avatar, setAvatar] = useState(current.avatar);
  return (
    <Dialog title="Create your engineer" onClose={onCancel} actions={<><button onClick={onCancel}>Cancel</button><button className={hasSave ? "danger" : "primary"} onClick={() => onStart(name, avatar)}>{hasSave ? "Erase progress and start" : "Start"}</button></>}>
      <div>
        <p className="small">You are a quantum systems engineer in Quantum City, 2046. Your name and avatar are only for show: they never change a mission, a score or a result.</p>
        <div className="ctl"><label htmlFor="player-name">Engineer name</label><input id="player-name" value={name} maxLength={MAX_NAME} autoComplete="off" onChange={(e) => setName(e.target.value)} placeholder={DEFAULT_NAME} /></div>
        <div role="radiogroup" aria-label="Avatar" className="avatar-row">
          {AVATARS.map((a) => (
            <label key={a.id} className={`avatar-opt ${avatar === a.id ? "on" : ""}`}>
              <input type="radio" name="avatar" value={a.id} checked={avatar === a.id} onChange={() => setAvatar(a.id)} /><AvatarFace a={a} /><span className="small">{a.label}</span>
            </label>))}
        </div>
        {hasSave && <p className="notice" role="alert">This replaces your saved campaign ({done} completed missions). Your settings and Quick Demo progress are kept.</p>}
      </div>
    </Dialog>
  );
}

/** Title screen: the animated city, the game's logo and ten clear choices. No long text, no installation notes. */
export function MainMenu() {
  const { go, progress, resetCampaign, data, startDemo } = useGame();
  const { open } = useUi();
  const { sfx } = useSettings();
  const profile = useProfile();
  const xp = totalXp(data, progress), lvl = levelInfo(xp);
  const [creating, setCreating] = useState(false);
  useEffect(() => { warmOverlays(); }, []);
  const done = Object.keys(progress.completed).length;
  const hasSave = done > 0 || Object.keys(progress.failures).length > 0;
  const total = data?.missions.length ?? 45;
  const toMap = () => { sfx("confirm"); go("district_selection"); };
  const start = (name: string, avatar: string) => { saveProfile({ name: sanitizeName(name), avatar }); setCreating(false); if (hasSave) resetCampaign(); sfx("confirm"); go("district_selection"); };
  return (
    <div className="menu-wrap">
      <CityPanorama />
      <div className="menu-panel">
        <Logo className="logo" />
        <div className="sub" aria-hidden="true">QUANTUM CITY · 2046</div>
        <nav className="menu-list menu-grid" aria-label="Main menu">
          {hasSave && <button className="primary wide" onClick={toMap}><Icon name="play" /> Continue Game <small>{profile.name}</small></button>}
          <button className={`${hasSave ? "" : "primary"} wide`} onClick={() => setCreating(true)}><Icon name="star" /> New Game</button>
          <button className="demo wide" onClick={() => { sfx("confirm"); startDemo(); }}><Icon name="star" /> Quick Demo <small>6 missions, guided</small></button>
          <button onClick={toMap}><Icon name="map" /> City Map</button>
          <button onClick={() => open("lab")}><Icon name="chip" /> Circuit Lab</button>
          <button onClick={() => open("crisis")}><Icon name="chip" /> Crisis Mode</button>
          <button onClick={() => open("challenge")}><Icon name="flask" /> Challenge Mode</button>
          <button onClick={() => open("sandbox")}><Icon name="flask" /> Scientific Sandbox</button>
          <button onClick={() => open("codex")}><Icon name="book" /> Quantum Codex</button>
          <button onClick={() => open("settings")}><Icon name="settings" /> Settings</button>
          <button onClick={() => open("credits")}><Icon name="info" /> Credits</button>
        </nav>
        <p className="menu-foot muted" role="status"><AvatarFace a={avatarOf(profile.avatar)} className="avatar tiny" /> {profile.name} · {done} / {total} missions completed{hasSave && data ? ` · Level ${lvl.level} ${lvl.title} · ${xp} XP` : ""}</p>
        <nav className="menu-secondary" aria-label="More">
          <button className="link" onClick={() => open("codex", "research")}>Research and benchmarks</button>
          <button className="link" onClick={() => open("share")}>Share Game</button>
        </nav>
      </div>
      {creating && <NewGameDialog hasSave={hasSave} done={done} onCancel={() => setCreating(false)} onStart={start} />}
    </div>
  );
}
