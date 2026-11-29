// The animated panorama of Quantum City behind the main menu: ocean, beach, palms, Art Deco blocks, quantum research towers, a bridge, slow clouds, a
// gently shifting sunset and, far away, the NEXUS-1 tower with its beacon. Original procedural SVG (no third-party art). All motion is CSS and is switched
// off by the game's reduced-motion setting (see styles.css); the still image is complete without it.
import { useId, useMemo, type ReactElement } from "react";

const W = 1600, H = 900, HORIZON = 600;
const PASTELS = ["#FFD3EA", "#FFFFFF", "#CFF6EA", "#FFF0C2", "#E9D9FF", "#D4F0FF"];

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function ArtDeco({ x, w, h, base, fill, seed }: { x: number; w: number; h: number; base: number; fill: string; seed: number }) {
  const r = rng(seed), top = base - h;
  const cols = Math.max(2, Math.floor(w / 14)), rows = Math.max(3, Math.floor(h / 22));
  const wins: ReactElement[] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (r() > 0.45) wins.push(<rect key={`${i}-${j}`} x={x + 7 + i * ((w - 14) / cols)} y={top + 24 + j * ((h - 34) / rows)} width={4} height={7} fill={r() > 0.5 ? "#7FE7FF" : "#FFB3DE"} opacity={0.75} className={r() > 0.85 ? "blink" : undefined} />);
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={fill} stroke="#B9A9E8" strokeWidth="1.2" />
      <rect x={x + w * 0.18} y={top - 14} width={w * 0.64} height={14} fill={fill} stroke="#B9A9E8" strokeWidth="1.2" />
      <rect x={x + w * 0.36} y={top - 26} width={w * 0.28} height={12} fill={fill} stroke="#B9A9E8" strokeWidth="1.2" />
      <path d={`M${x + w * 0.5} ${top - 26}V${top - 44}`} stroke="#B967FF" strokeWidth="2" />
      <rect x={x} y={top + 10} width={w} height={4} fill="#01CDFE" opacity=".55" /><rect x={x} y={top + 16} width={w} height={2} fill="#FF71CE" opacity=".6" />
      {wins}
    </g>
  );
}

function Tower({ x, h, base, s = 1 }: { x: number; h: number; base: number; s?: number }) {
  const top = base - h;
  return (
    <g>
      <path d={`M${x - 20 * s} ${base}L${x - 13 * s} ${top + 40}L${x} ${top}L${x + 13 * s} ${top + 40}L${x + 20 * s} ${base}Z`} fill="#EEF8FF" stroke="#8FD8F2" strokeWidth="1.4" />
      <ellipse cx={x} cy={top + 62} rx={30 * s} ry={7 * s} fill="none" stroke="#01CDFE" strokeWidth="2.4" className="ring" />
      <ellipse cx={x} cy={top + 62} rx={30 * s} ry={7 * s} fill="none" stroke="#B967FF" strokeWidth="1" opacity=".7" />
      <path d={`M${x} ${top}V${top - 34}`} stroke="#B967FF" strokeWidth="2" /><circle cx={x} cy={top - 36} r="4" fill="#FF71CE" className="beacon" />
    </g>
  );
}

function Palm({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  const d = flip ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * d} ${s})`}><g className="palm"> {/* the sway animates the inner group: a CSS transform would replace the placement transform */}
      <path d="M0 0C6 -60 -2 -130 14 -190" stroke="#8A5A3C" strokeWidth="9" fill="none" strokeLinecap="round" />
      {[[-86, -16], [-60, -52], [-20, -74], [30, -64], [74, -30], [92, 10], [48, -84]].map(([dx, dy], i) => (
        <path key={i} d={`M14 -190Q${14 + dx * 0.5} ${-190 + dy - 30} ${14 + dx} ${-190 + dy + 40}Q${14 + dx * 0.5} ${-190 + dy + 4} 14 -190Z`} fill={i % 2 ? "#17A589" : "#2BC49A"} />
      ))}
    </g></g>
  );
}

export function CityPanorama() {
  const uid = useId().replace(/:/g, "");
  const blocks = useMemo(() => {
    const r = rng(11), out: { x: number; w: number; h: number; fill: string; seed: number }[] = [];
    let x = 40;
    while (x < W - 60) { const w = 52 + Math.floor(r() * 46), h = 90 + Math.floor(r() * 150); out.push({ x, w, h, fill: PASTELS[Math.floor(r() * PASTELS.length)], seed: 100 + out.length }); x += w + 8 + Math.floor(r() * 18); }
    return out;
  }, []);
  const far = useMemo(() => { const r = rng(5), out: { x: number; w: number; h: number }[] = []; let x = -20; while (x < W) { const w = 30 + Math.floor(r() * 40); out.push({ x, w, h: 50 + Math.floor(r() * 120) }); x += w + 4; } return out; }, []);
  return (
    <div className="scene panorama" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8EDCFF" /><stop offset=".55" stopColor="#FFE0F0" /><stop offset="1" stopColor="#FFEFC4" /></linearGradient>
          <linearGradient id={`dusk${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B967FF" stopOpacity=".5" /><stop offset=".7" stopColor="#FF9F5A" stopOpacity=".45" /><stop offset="1" stopColor="#FF71CE" stopOpacity=".5" /></linearGradient>
          <linearGradient id={`sea${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7DE8F5" /><stop offset="1" stopColor="#1FB5D6" /></linearGradient>
          <radialGradient id={`sun${uid}`}><stop offset="0" stopColor="#FFF6D6" /><stop offset=".5" stopColor="#FFD27A" stopOpacity=".85" /><stop offset="1" stopColor="#FF9F5A" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill={`url(#sky${uid})`} />
        <rect width={W} height={HORIZON + 40} fill={`url(#dusk${uid})`} className="dusk" />
        <circle cx="1180" cy="470" r="190" fill={`url(#sun${uid})`} className="sun" />
        {[[200, 120, 1], [620, 70, 0.8], [980, 150, 1.2], [1360, 90, 0.9], [1500, 210, 0.7]].map(([cx, cy, k], i) => (
          <g key={i} className="cloud" style={{ animationDuration: `${120 + i * 35}s`, animationDelay: `${-i * 30}s` }} opacity=".92">
            <ellipse cx={cx} cy={cy} rx={90 * k} ry={22 * k} fill="#FFFFFF" /><ellipse cx={cx + 50 * k} cy={cy - 14 * k} rx={56 * k} ry={22 * k} fill="#FFFFFF" /><ellipse cx={cx - 46 * k} cy={cy - 8 * k} rx={46 * k} ry={18 * k} fill="#FFFFFF" />
          </g>
        ))}
        <g opacity=".55">{far.map((b, i) => <rect key={i} x={b.x} y={HORIZON - b.h} width={b.w} height={b.h} fill="#D9CCF7" />)}</g>
        <Tower x={1010} h={330} base={HORIZON} s={1.35} />
        <text x="1010" y={HORIZON - 372} textAnchor="middle" fontFamily="Orbitron, sans-serif" fontSize="14" fill="#6E3BC9" letterSpacing="3">NEXUS-1</text>
        <rect x="0" y={HORIZON} width={W} height={H - HORIZON} fill={`url(#sea${uid})`} />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="wave" style={{ animationDuration: `${9 + i * 2}s`, animationDelay: `${-i * 1.7}s` }} d={`M-200 ${HORIZON + 40 + i * 34}q50 -14 100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0t100 0`} stroke="#FFFFFF" strokeOpacity={0.45 - i * 0.04} strokeWidth="2" fill="none" />)}
        <rect x="1100" y={HORIZON + 6} width="160" height="3" rx="1.5" fill="#FFF3C4" opacity=".7" className="glint" />
        <g>{/* bridge */}
          <rect x="240" y={HORIZON + 20} width="920" height="9" fill="#F4EAFF" stroke="#B9A9E8" />
          {[330, 700, 1070].map((px) => <g key={px}><rect x={px - 7} y={HORIZON - 80} width="14" height="108" fill="#FFFFFF" stroke="#B9A9E8" /><path d={`M${px - 360} ${HORIZON + 20}Q${px - 180} ${HORIZON - 70} ${px} ${HORIZON - 80}Q${px + 180} ${HORIZON - 70} ${px + 360} ${HORIZON + 20}`} stroke="#FF71CE" strokeWidth="2" fill="none" opacity=".8" /></g>)}
        </g>
        <rect x="0" y={HORIZON + 130} width={W} height="170" fill="#FFF1DC" opacity=".0" />
        <path d={`M0 ${H - 120}Q400 ${H - 170} 800 ${H - 150}T1600 ${H - 130}V${H}H0Z`} fill="#FFF1DC" /><path d={`M0 ${H - 118}Q400 ${H - 168} 800 ${H - 148}T1600 ${H - 128}`} stroke="#FFFFFF" strokeWidth="6" fill="none" opacity=".7" />
        <g transform={`translate(0 ${H - 142})`}>{blocks.map((b) => <ArtDeco key={b.seed} x={b.x} w={b.w} h={b.h} base={0} fill={b.fill} seed={b.seed} />)}</g>
        <Tower x={380} h={250} base={H - 142} /><Tower x={1360} h={290} base={H - 142} s={1.15} />
        <Palm x={90} y={H + 20} s={1.5} /><Palm x={250} y={H + 30} s={1.05} flip /><Palm x={W - 110} y={H + 20} s={1.6} flip /><Palm x={W - 300} y={H + 30} s={1.1} />
        <rect width={W} height={H} fill="#FFFFFF" opacity=".05" />
      </svg>
    </div>
  );
}
