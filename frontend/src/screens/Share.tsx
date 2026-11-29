import { useRef, useState } from "react";
import { Icon } from "../art";
import { Panel } from "../components/common";
import { GAME_URL, REPO_URL } from "../config";

const DEMO_URL = `${GAME_URL}#/demo`;

/** Copies text; falls back to selecting the visible field when the Clipboard API is not available (plain http, old browsers, some embedded views). */
async function copy(text: string, input: HTMLInputElement | null): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  try { input?.focus(); input?.select(); return typeof document.execCommand === "function" && document.execCommand("copy"); } catch { return false; }
}

export function Share({ onClose }: { onClose: () => void }) {
  const gameRef = useRef<HTMLInputElement>(null), demoRef = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useState("");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const base = import.meta.env.BASE_URL;
  const doCopy = async (text: string, ref: React.RefObject<HTMLInputElement | null>, what: string) => setSaid((await copy(text, ref.current)) ? `${what} copied.` : `Could not copy automatically: the link is selected, press Ctrl+C (or long-press) to copy it.`);
  const doShare = async () => { try { await navigator.share({ title: "QTA6 — Quantum City", text: "A quantum error detection, mitigation and correction game.", url: GAME_URL }); } catch { /* cancelled */ } };
  return (
    <div>
      <div className="row"><button onClick={onClose}>← Back</button><h2 style={{ margin: 0 }}>Share Game</h2></div>
      <Panel title="Play link" accent="pink">
        <p>Anyone can play in a browser: no installation, no account, no server needed.</p>
        <div className="ctl"><label htmlFor="share-game">Game</label><input id="share-game" ref={gameRef} readOnly value={GAME_URL} onFocus={(e) => e.currentTarget.select()} style={{ width: "min(100%, 30rem)" }} />
          <button onClick={() => void doCopy(GAME_URL, gameRef, "Game link")}><Icon name="link" /> Copy link</button>
          {canShare && <button onClick={() => void doShare()}>Share…</button>}</div>
        <div className="ctl"><label htmlFor="share-demo">Quick Demo</label><input id="share-demo" ref={demoRef} readOnly value={DEMO_URL} onFocus={(e) => e.currentTarget.select()} style={{ width: "min(100%, 30rem)" }} />
          <button onClick={() => void doCopy(DEMO_URL, demoRef, "Quick Demo link")}><Icon name="link" /> Copy link</button></div>
        <p role="status" className="small">{said}</p>
      </Panel>
      <Panel title="QR codes">
        <div className="row" style={{ alignItems: "flex-start" }}>
          <figure style={{ margin: 0 }}><img src={`${base}brand/qr-game.svg`} width={180} height={180} alt={`QR code that opens the game at ${GAME_URL}`} /><figcaption className="small muted">Game</figcaption></figure>
          <figure style={{ margin: 0 }}><img src={`${base}brand/qr-demo.svg`} width={180} height={180} alt={`QR code that opens the Quick Demo at ${DEMO_URL}`} /><figcaption className="small muted">Quick Demo</figcaption></figure>
        </div>
        <p className="muted small">Both codes were decoded again after they were generated and open exactly the links above. The image files are in the repository under <code>frontend/public/brand/</code> (SVG and PNG).</p>
      </Panel>
      <Panel title="What a link does and does not do">
        <ul className="small">
          <li>The link starts the game for whoever opens it. <strong>Your progress is stored in your own browser only</strong> and is not part of the link; there is no account and no cloud sync. To move progress to another device use the save file in Settings.</li>
          <li>Direct links open a screen after the opening: <code>#/city</code>, <code>#/demo</code>, <code>#/lab</code>, <code>#/codex</code>. A link to a mission never skips the unlock rules.</li>
          <li>Source code and documentation: <a href={REPO_URL} target="_blank" rel="noreferrer">{REPO_URL}</a>.</li>
        </ul>
      </Panel>
    </div>
  );
}
