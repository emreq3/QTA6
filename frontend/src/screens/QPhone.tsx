import { useEffect, useRef, useState } from "react";
import { Icon, Portrait } from "../art";
import { CAST, DISTRICT_ART, type CharacterId } from "../content/narrative";
import { buildMessages } from "../content/messages";
import { OPERATIONS } from "../content/crisis";
import { isStory, levelInfo, starsOf, totalXp } from "../progression";
import { useProfile } from "../profile";
import { cityRestoration, districtRestoration } from "../restoration";
import { ScientificText } from "../math";
import { useGame } from "../store";
import { useUi } from "../ui";
import type { Json } from "../engine";

type App = "messages" | "missions" | "map" | "wallet" | "codex" | "contacts" | "status" | "log";
const APPS: { id: App; label: string; icon: string }[] = [
  { id: "messages", label: "Messages", icon: "info" }, { id: "missions", label: "Missions", icon: "star" }, { id: "map", label: "City Map", icon: "map" }, { id: "wallet", label: "Q-Wallet", icon: "lock" },
  { id: "codex", label: "Quantum Codex", icon: "book" }, { id: "contacts", label: "Contacts", icon: "users" }, { id: "status", label: "City Status", icon: "chip" }, { id: "log", label: "Research Log", icon: "flask" },
];
const ROLE = (m: Json) => (isStory(m) ? "story" : "side operation");

/** Q-PHONE: the player's in-game phone. A panel on the right of the screen (full screen on a phone-sized window). Everything in it is derived from the save and from
 *  pre-written text; it has no network and no hidden state. */
export function QPhone({ onClose }: { onClose: () => void }) {
  const { data, progress, state, go, selectMission, isUnlocked, mode } = useGame();
  const { open } = useUi();
  const profile = useProfile();
  const [app, setApp] = useState<App | null>(null);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.focus(); const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [onClose]);
  if (!data) return null;
  const missions = data.missions as Json[];
  const canStart = (state === "main_menu" || state === "district_selection") && mode === "campaign";
  const goMission = (id: string) => { onClose(); if (state === "main_menu") go("district_selection"); selectMission(id); };
  const goMap = () => { onClose(); if (state === "main_menu") go("district_selection"); };
  const xp = totalXp(data, progress), lvl = levelInfo(xp), city = cityRestoration(data, progress);
  const msgs = buildMessages(data, progress, profile.name).reverse();
  const available = missions.filter((m) => !(m.id in progress.completed) && isUnlocked(m));
  const finished = missions.filter((m) => m.id in progress.completed);
  const contacts = Object.values(CAST);
  return (
    <aside className="qphone" ref={ref} tabIndex={-1} role="complementary" aria-label="Q-PHONE">
      <div className="qphone-head"><strong>Q-PHONE</strong><span className="muted small">{profile.name} · Level {lvl.level}</span><button className="small ghost" onClick={onClose} aria-label="Close Q-PHONE"><Icon name="cross" /></button></div>
      {app === null ? (
        <div className="qphone-home" role="group" aria-label="Apps">{APPS.map((a) => <button key={a.id} onClick={() => (a.id === "map" ? goMap() : a.id === "codex" ? (onClose(), open("codex")) : setApp(a.id))}><Icon name={a.icon} /><span>{a.label}</span></button>)}</div>
      ) : (
        <div className="qphone-app">
          <div className="row"><button className="small" onClick={() => setApp(null)}>← Apps</button><h2 style={{ margin: 0 }}>{APPS.find((a) => a.id === app)!.label}</h2></div>
          {app === "messages" && <ul className="qphone-list">{msgs.map((m) => <li key={m.id} className={`msg ${m.tag}`}><Portrait who={m.from} className="portrait tiny" /><div><strong>{CAST[m.from].name}</strong><div className="small"><ScientificText text={m.text} /></div></div></li>)}</ul>}
          {app === "missions" && <>
            <h3>Available now</h3>
            {available.length === 0 ? <p className="muted small">Nothing is waiting. Every unlocked mission is done.</p> : <ul className="qphone-list">{available.map((m) => (
              <li key={m.id}><div><strong>{m.id} · {m.title}</strong> <span className="chip">{ROLE(m)}</span><div className="small muted">{OPERATIONS[m.id]?.goal}</div></div>
                {canStart ? <button className="small primary" onClick={() => goMission(m.id)}>Open briefing</button> : <span className="muted small">finish what you are doing first</span>}</li>))}</ul>}
            <p className="muted small">Side operations are optional and nothing else depends on them.</p>
          </>}
          {app === "wallet" && <p>Q-Wallet will show City Tokens, the cosmetic rewards of the campaign. <strong>They are not built yet</strong>: there is nothing to spend or earn, and nothing here can change a mission's scientific budget.</p>}
          {app === "contacts" && <ul className="qphone-list">{contacts.map((c) => <li key={c.id}><Portrait who={c.id as CharacterId} className="portrait tiny" /><div><strong>{c.name}</strong><div className="small">{c.title}</div><div className="small muted">{c.specialty}</div></div></li>)}</ul>}
          {app === "status" && <>
            <p><strong>City restoration {city.percent} %</strong> · {city.status}</p>
            <ul className="qphone-list">{(data.districts as Json[]).map((d) => { const r = districtRestoration(data, progress, d.id); return <li key={d.id}><div style={{ flex: 1 }}><strong>{d.name}</strong> <span className="muted small">{r.done}/{r.total} · {r.percent} % {r.status}</span><div className="bar" role="progressbar" aria-label={`${d.name} restoration`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={r.percent}><i style={{ width: `${r.percent}%` }} /></div><div className="small muted">{DISTRICT_ART[d.id].arc}</div></div></li>; })}</ul>
            <p className="muted small">Restoration is a fictional city metric computed from your completed missions and stars; it is not a measurement of any device.</p>
          </>}
          {app === "log" && (finished.length === 0 ? <p className="muted small">No experiment finished yet.</p> : <ul className="qphone-list">{finished.map((m) => <li key={m.id}><div><strong>{m.id} · {m.title}</strong><div className="small muted">{m.pillar} · {m.kind} · best score {progress.completed[m.id].best_score} · {"★".repeat(starsOf(progress, m.id))}{"☆".repeat(3 - starsOf(progress, m.id))} <span style={{ whiteSpace: "nowrap" }}>· {progress.completed[m.id].attempts} attempt{progress.completed[m.id].attempts === 1 ? "" : "s"}</span></div></div></li>)}</ul>)}
        </div>
      )}
    </aside>
  );
}
