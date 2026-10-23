// Scènes « signature » plein écran (direction artistique DR STUDIO : bleu nuit, or, Cinzel, Cormorant Garamond).
// Inspirées du prompt Prompt Motion n° 2 (« animation 3D continue ») mais adaptées : 3D CSS au lieu de three.js /
// WebGL (déterministe, réaliste sur un portable sans GPU dédié), format vertical, synchronisation sur la parole.
// Chaque valeur est une fonction pure du temps de la scène : même image à l'aperçu et à l'export.
import React from "react";
import { fallbackStack, sceneEnvelope } from "../../editor/scenes.ts";
import type { PlannedScene, SceneStyle } from "../../editor/types.ts";

type Props = { scene: PlannedScene; style: SceneStyle; t: number; width: number; height: number; k: number };

// ---------------------------------------------------------------- courbes (pures)
const c01 = (x: number) => Math.min(1, Math.max(0, x));
const expoOut = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * c01(x)));
const inOut = (x: number) => {
  const v = c01(x);
  return v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
};
/** Ressort amorti (léger dépassement) : 0 avant le départ, tend vers 1. */
const spring = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-6.5 * x) * Math.cos(9 * x));
const p = (t: number, a: number, d: number) => c01((t - a) / d);
/** Images clés [temps, valeur] avec transitions douces (pas de mouvement linéaire). */
const keys = (t: number, k: readonly (readonly [number, number])[]) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * inOut((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
};
const itemAt = (scene: PlannedScene, i: number, fallback: number) => scene.itemTimes?.[i] ?? fallback;

// ---------------------------------------------------------------- icônes (tracées)
const ICONS: { re: RegExp; d: string[] }[] = [
  { re: /activ|métier|metier|service/i, d: ["M3 8h18v12H3z", "M9 8V5h6v3", "M3 13h18"] },
  { re: /emplac|adresse|lieu|où|localis/i, d: ["M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z", "M12 6.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5"] },
  { re: /produit|offre|catalogue/i, d: ["M5 8h14l-1.2 12H6.2z", "M9 8V6a3 3 0 0 1 6 0v2"] },
  { re: /command|achat|acheter|panier|payer/i, d: ["M2 3h3l2.5 12h11l2-8H6", "M9 19.5a1.5 1.5 0 1 1 0 .1", "M18 19.5a1.5 1.5 0 1 1 0 .1"] },
];
const Icon: React.FC<{ label: string; size: number; color: string; draw: number }> = ({ label, size, color, draw }) => {
  const d = (ICONS.find((x) => x.re.test(label)) ?? { d: ["M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18"] }).d;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {d.map((path, i) => (
        <path key={i} d={path} pathLength={1} fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - c01(draw * 1.3 - i * 0.15)} />
      ))}
    </svg>
  );
};

/** Fond commun : bleu nuit avec une lumière douce au centre (profondeur, pas de lueur sur le texte). */
const Backdrop: React.FC<{ style: SceneStyle; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: `radial-gradient(120% 70% at 50% 42%, #16336b 0%, ${style.palette.background} 58%, #050f24 100%)` }}>{children}</div>
);

// ---------------------------------------------------------------- 1. mur de cartes 3D (prompt 2 adapté)
const COLS = 8;
const ROWS = 5;
const HERO_COLS = [-1.5, -0.5, 0.5, 1.5];

export const MurCartes: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const D = scene.duration;
  const gold = style.palette.accent;
  const items = scene.items.slice(0, 4);
  const tt = items.map((_, i) => itemAt(scene, i, 0.6 + i * 1.2));
  const CW = 420 * k;
  const CH = 560 * k;
  const GAP = 48 * k;
  const R = 1500 * k;
  const STEP = 18; // degrés entre deux colonnes : arc ≥ largeur d'une carte (pas de chevauchement)
  // Caméra (plans nommés, enchaînés sans coupe) : macro + mise au point → recul → grue → arrivée sur la dernière carte.
  const t3 = tt[3] ?? D * 0.75;
  // La caméra se tourne vers chaque carte au moment où son mot est prononcé (ry = −angle de la carte).
  const face = (i: number) => -HERO_COLS[i] * STEP;
  const dist = keys(t, [[0, -520 * k], [tt[0] + 0.1, -130 * k], [tt[1] + 0.2, 60 * k], [tt[2] + 0.2, 260 * k], [t3 + 0.1, 900 * k], [D, 1050 * k]]);
  const ry = keys(t, [[0, face(0)], [tt[0] + 0.1, face(0)], [tt[1] + 0.2, face(1)], [tt[2] + 0.2, face(2)], [t3 + 0.1, face(3)], [D, face(3)]]);
  const rx = keys(t, [[0, -2], [tt[1], 0], [tt[2] + 0.2, 10], [t3, 12], [D, 14]]);
  const lift = keys(t, [[0, 0], [tt[2], 0], [t3, 120 * k], [D, 160 * k]]);
  const focus = 1 - expoOut(p(t, 0.05, 0.55)); // flou de mise au point au début
  const wave = -6 + 12 * (t / D); // vague dorée qui balaie le mur de gauche à droite
  const cards: React.ReactNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const col = c - (COLS - 1) / 2;
      const row = r - (ROWS - 1) / 2;
      const hero = row === 0 ? HERO_COLS.indexOf(col) : -1;
      const near = Math.exp(-((col - wave) ** 2) / 1.1);
      const on = hero >= 0 && hero < items.length ? spring(t - tt[hero]) : 0;
      const lit = c01(on);
      const unhinge = hero === 3 ? spring((t - t3) * 0.9) : 0;
      const fade = 1 - Math.min(0.75, Math.abs(col) * 0.11 + Math.abs(row) * 0.12);
      const label = hero >= 0 ? (items[hero] ?? "") : "";
      const [lead, ...rest] = label.split(" ");
      cards.push(
        <div
          key={`${r}-${c}`}
          style={{
            position: "absolute",
            left: -CW / 2,
            top: -CH / 2,
            width: CW,
            height: CH,
            transformStyle: "preserve-3d",
            transform: `rotateY(${col * STEP}deg) translateZ(${-R}px) translateY(${row * (CH + GAP)}px) translateZ(${unhinge * 1100 * k}px) rotateY(${-unhinge * 24}deg) rotateX(${near * 7}deg)`,
            transformOrigin: "50% 100%",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 26 * k,
              background: lit > 0 ? `linear-gradient(160deg, rgba(232,197,71,${0.22 * lit}) 0%, #10295a 55%, #0a1f44 100%)` : "linear-gradient(160deg, #13306a 0%, #0c2350 60%, #081a3c 100%)",
              border: `${(1.5 + 2 * lit) * k}px solid rgba(232,197,71,${0.14 + 0.45 * near + 0.5 * lit})`,
              boxShadow: `0 ${18 * k}px ${40 * k}px rgba(2,8,22,0.55)`,
              opacity: fade + (1 - fade) * lit,
              overflow: "hidden",
            }}
          >
            {/* Carte « page » : esquisse discrète ; carte héros : icône + libellé quand le mot est prononcé. */}
            {hero < 0 || lit < 0.02 ? (
              <>
                <div style={{ position: "absolute", left: 28 * k, top: 30 * k, width: 54 * k, height: 54 * k, borderRadius: "50%", background: "rgba(154,163,178,0.16)" }} />
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ position: "absolute", left: 28 * k, top: (120 + i * 44) * k, width: (CW - 56 * k) * (1 - i * 0.22), height: 14 * k, borderRadius: 7 * k, background: `rgba(154,163,178,${0.13 + near * 0.12})` }} />
                ))}
              </>
            ) : (
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 * k }}>
                <Icon label={label} size={136 * k} color={gold} draw={lit} />
                <div style={{ overflow: "hidden", textAlign: "center" }}>
                  <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 54 * k, color: style.palette.text, transform: `translateY(${(1 - lit) * 60 * k}px)` }}>{lead.toLocaleLowerCase("fr-FR")}</div>
                  <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: Math.min(50 * k, (CW * 0.86) / Math.max(1, rest.join(" ").length * 0.78)), letterSpacing: "0.03em", color: gold, textTransform: "uppercase", transform: `translateY(${(1 - lit) * 60 * k}px)` }}>{rest.join(" ")}</div>
                </div>
              </div>
            )}
          </div>
        </div>,
      );
    }
  }
  return (
    <Backdrop style={style}>
      <div style={{ position: "absolute", inset: 0, perspective: 1200 * k, perspectiveOrigin: "50% 45%", filter: focus > 0.01 ? `blur(${focus * 9 * k}px)` : undefined }}>
        <div style={{ position: "absolute", left: width / 2, top: height * 0.45, transformStyle: "preserve-3d", transform: `translateY(${lift}px) translateZ(${R - dist}px) rotateX(${rx}deg) rotateY(${ry}deg)` }}>{cards}</div>
      </div>
      {/* Brume de profondeur : le bas et le haut du mur se perdent dans le bleu nuit. */}
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, rgba(5,15,36,0.85) 0%, rgba(5,15,36,0) 22%, rgba(5,15,36,0) 70%, rgba(5,15,36,0.9) 100%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.12, textAlign: "center", fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 76 * k, color: style.palette.text, opacity: expoOut(p(t, 0.25, 0.4)) }}>
        il cherche…
      </div>
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 2. page de profil presque vide
export const PageProfil: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const D = scene.duration;
  const gold = style.palette.accent;

  const tt = [0, 1, 2].map((i) => itemAt(scene, i, 0.8 + i * 0.9));
  const on = tt.map((x) => c01(spring(t - x)));
  const PW = 600 * k;
  const PH = 1080 * k;
  const left = (width - PW) / 2;
  const top = height * 0.2;
  const tiltX = keys(t, [[0, 14], [D, 4]]);
  const tiltY = keys(t, [[0, -12], [D, -3]]);
  const push = keys(t, [[0, 0.9], [D, 1.0]]);
  const dashed = `${2 * k}px dashed rgba(154,163,178,0.35)`;
  const q = (x: number, y: number, s: number, show: number) => (
    <div style={{ position: "absolute", left: x, top: y, fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: s, color: gold, opacity: 0.45 * (1 - show) * expoOut(p(t, 0.3, 0.5)) }}>?</div>
  );
  const callout = (i: number, label: string, y: number, side: "g" | "d") => (
    <div style={{ position: "absolute", top: y, [side === "g" ? "left" : "right"]: 34 * k, width: left - 50 * k, textAlign: side === "g" ? "right" : "left", fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 31 * k, lineHeight: 1.12, letterSpacing: "0.04em", color: gold, opacity: on[i], transform: `translateX(${(1 - on[i]) * (side === "g" ? -30 : 30) * k}px)` }}>
      {label}
    </div>
  );
  return (
    <Backdrop style={style}>
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.07, textAlign: "center" }}>
        <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 50 * k, color: style.palette.text, opacity: expoOut(p(t, 0.1, 0.4)) }}>{scene.subtitle}</div>
        <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 78 * k, letterSpacing: "0.05em", color: gold, opacity: expoOut(p(t, 0.35, 0.4)), transform: `scale(${1.15 - 0.15 * expoOut(p(t, 0.35, 0.4))})` }}>{scene.title.toLocaleUpperCase("fr-FR")}</div>
      </div>
      <div style={{ position: "absolute", inset: 0, perspective: 1600 * k }}>
        <div style={{ position: "absolute", left, top, width: PW, height: PH, borderRadius: 74 * k, background: "#061430", border: `${2 * k}px solid rgba(232,197,71,0.4)`, boxShadow: `0 ${40 * k}px ${90 * k}px rgba(0,0,0,0.55)`, transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(${push})`, transformOrigin: "50% 40%" }}>
          <div style={{ position: "absolute", inset: 22 * k, borderRadius: 54 * k, background: "#0c2249", overflow: "hidden" }}>
            {/* Couverture absente */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 250 * k, border: dashed, borderRadius: `${54 * k}px ${54 * k}px 0 0`, background: "rgba(154,163,178,0.05)" }} />
            {q(250 * k, 70 * k, 96 * k, 0)}
            {/* Photo de profil : pointillés, puis remplie au mot prononcé */}
            <div style={{ position: "absolute", left: 40 * k, top: 170 * k, width: 170 * k, height: 170 * k, borderRadius: "50%", border: on[1] > 0.05 ? `${5 * k}px solid ${gold}` : dashed, background: on[1] > 0.05 ? `radial-gradient(circle at 50% 38%, ${gold} 0 22%, transparent 23%), radial-gradient(ellipse at 50% 100%, ${gold} 0 42%, transparent 43%), #13306a` : "#0c2249", transform: `scale(${0.85 + 0.15 * on[1]})` }} />
            {/* Nom et présentation : vides */}
            <div style={{ position: "absolute", left: 40 * k, top: 370 * k, width: 300 * k, height: 34 * k, borderRadius: 17 * k, border: dashed }} />
            <div style={{ position: "absolute", left: 40 * k, top: 424 * k, width: 470 * k, height: 22 * k, borderRadius: 11 * k, border: dashed }} />
            <div style={{ position: "absolute", left: 40 * k, top: 460 * k, width: 400 * k, height: 22 * k, borderRadius: 11 * k, border: dashed }} />
            {q(450 * k, 360 * k, 64 * k, 0)}
            {/* Numéro WhatsApp */}
            <div style={{ position: "absolute", left: 40 * k, top: 512 * k, height: 62 * k, padding: `0 ${26 * k}px`, borderRadius: 31 * k, display: "flex", alignItems: "center", gap: 14 * k, background: gold, color: style.palette.background, fontFamily: fallbackStack(style.bodyFont), fontWeight: 700, fontSize: 32 * k, opacity: on[2], transform: `scale(${0.6 + 0.4 * on[2]})`, transformOrigin: "0 50%" }}>
              <svg width={30 * k} height={30 * k} viewBox="0 0 24 24" aria-hidden><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2" fill={style.palette.background} /></svg>
              +225 •• •• •• ••
            </div>
            {/* Publications : grille vide, remplie case par case */}
            {Array.from({ length: 6 }, (_, i) => {
              const cell = c01(spring(t - tt[0] - i * 0.07));
              return (
                <div key={i} style={{ position: "absolute", left: (24 + (i % 3) * 178) * k, top: (606 + Math.floor(i / 3) * 178) * k, width: 168 * k, height: 168 * k, borderRadius: 14 * k, border: cell > 0.05 ? "none" : dashed, background: cell > 0.05 ? (i % 2 ? `linear-gradient(135deg, ${gold}, #b8932b)` : "linear-gradient(135deg, #1d4590, #13306a)") : "transparent", transform: `scale(${0.7 + 0.3 * cell})` }} />
              );
            })}
          </div>
        </div>
      </div>
      {callout(0, "PUBLICATIONS", top + 720 * k, "g")}
      {callout(1, "PHOTO DE PROFIL", top + 260 * k, "g")}
      {callout(2, "WHATSAPP", top + 560 * k, "d")}
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 3. manifeste : « pas une décoration » → porte d'entrée
export const Manifeste: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const gold = style.palette.accent;
  const [neg = "", pos = ""] = scene.items;
  const t0 = itemAt(scene, 0, 0.4);
  const t1 = itemAt(scene, 1, 1.4);
  const negWords = neg.split(" ");
  const negKey = negWords.pop() ?? "";
  const strike = inOut(p(t, t0 + 0.2, 0.4));
  const away = expoOut(p(t, t1 - 0.05, 0.5));
  const frame = expoOut(p(t, t1, 0.45));
  const door = spring((t - t1 - 0.2) * 0.8);
  const titleIn = expoOut(p(t, t1 + 0.35, 0.45));
  const subIn = expoOut(p(t, t1 + 0.8, 0.45));
  const DW = 380 * k;
  const DH = 640 * k;
  const cx = width / 2;
  const doorTop = height * 0.3;
  const keyIn = expoOut(p(t, t0, 0.25));
  return (
    <Backdrop style={style}>
      {/* Négation : monte et s'efface quand la porte apparaît */}
      <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.36 - away * height * 0.24, textAlign: "center", transform: `scale(${1 - 0.45 * away})`, opacity: 1 - 0.65 * away }}>
        <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 70 * k, color: style.palette.text, opacity: expoOut(p(t, 0.05, 0.35)) }}>{negWords.join(" ").toLocaleLowerCase("fr-FR")}</div>
        <div style={{ position: "relative", display: "inline-block", fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: Math.min(118 * k, (width * 0.86) / Math.max(1, negKey.length * 0.78)), color: style.palette.text, opacity: keyIn, transform: `scale(${1.2 - 0.2 * keyIn})`, filter: keyIn < 1 ? `blur(${(1 - keyIn) * 8 * k}px)` : undefined }}>
          {negKey.toLocaleUpperCase("fr-FR")}
          <div style={{ position: "absolute", left: "-3%", top: "52%", height: 9 * k, width: `${106 * strike}%`, background: gold }} />
        </div>
      </div>
      {/* Porte : cadre doré qui se dessine, battant qui s'ouvre sur la lumière */}
      <div style={{ position: "absolute", inset: 0, perspective: 1500 * k, opacity: frame }}>
        <div style={{ position: "absolute", left: cx - DW / 2, top: doorTop, width: DW, height: DH, background: `radial-gradient(120% 90% at 50% 60%, rgba(232,197,71,${0.85 * c01(door)}) 0%, rgba(232,197,71,${0.25 * c01(door)}) 45%, #061430 80%)`, border: `${6 * k}px solid ${gold}`, borderBottom: "none", borderRadius: `${DW / 2}px ${DW / 2}px 0 0`, transform: `scaleY(${frame})`, transformOrigin: "50% 100%" }} />
        <div style={{ position: "absolute", left: cx - DW / 2 + 6 * k, top: doorTop + 6 * k, width: DW - 12 * k, height: DH - 6 * k, borderRadius: `${DW / 2}px ${DW / 2}px 0 0`, background: "linear-gradient(90deg, #13306a, #0c2350)", border: `${2 * k}px solid rgba(232,197,71,0.5)`, transformOrigin: "0% 50%", transform: `rotateY(${-80 * door}deg)`, boxShadow: `inset ${-20 * k}px 0 ${40 * k}px rgba(0,0,0,0.35)` }}>
          <div style={{ position: "absolute", right: 34 * k, top: "52%", width: 18 * k, height: 18 * k, borderRadius: "50%", background: gold }} />
        </div>
        <div style={{ position: "absolute", left: cx - DW * 0.9, top: doorTop + DH, width: DW * 1.8, height: 6 * k, background: gold, transform: `scaleX(${frame})` }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: doorTop + DH + 60 * k, textAlign: "center" }}>
        <div style={{ overflow: "hidden", padding: `0 ${20 * k}px` }}>
          <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: Math.min(76 * k, (width * 0.9) / Math.max(1, pos.length * 0.74)), letterSpacing: "0.03em", color: gold, transform: `translateY(${(1 - titleIn) * 110}%)` }}>{pos.toLocaleUpperCase("fr-FR")}</div>
        </div>
        <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 58 * k, color: style.palette.text, opacity: subIn, transform: `translateY(${(1 - subIn) * 24 * k}px)` }}>{scene.subtitle}</div>
      </div>
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 4. chrono : « en 10 secondes ? » + monogramme
export const Chrono: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const D = scene.duration;
  const gold = style.palette.accent;
  const n = scene.title || "10";
  const ring = inOut(p(t, 0.1, Math.max(0.6, D - 0.9)));
  const numIn = expoOut(p(t, 0.05, 0.35));
  const sub = expoOut(p(t, 0.3, 0.4));
  const size = 560 * k;
  const r = size / 2 - 14 * k;
  const C = 2 * Math.PI * r;
  const cx = width / 2;
  const cy = height * 0.43;
  return (
    <Backdrop style={style}>
      <svg width={size} height={size} style={{ position: "absolute", left: cx - size / 2, top: cy - size / 2, transform: "rotate(-90deg)" }} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(154,163,178,0.18)" strokeWidth={6 * k} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={gold} strokeWidth={8 * k} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - ring)} />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: cy - 200 * k, textAlign: "center", fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 300 * k, lineHeight: 1, color: gold, opacity: numIn, transform: `scale(${1.25 - 0.25 * numIn})`, filter: numIn < 1 ? `blur(${(1 - numIn) * 10 * k}px)` : undefined }}>{n}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: cy + 70 * k, textAlign: "center", fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 84 * k, color: style.palette.text, opacity: sub, transform: `translateY(${(1 - sub) * 30 * k}px)` }}>{scene.subtitle || "secondes"}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: cy + size / 2 + 90 * k, textAlign: "center", fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 44 * k, letterSpacing: "0.12em", color: style.palette.text, opacity: expoOut(p(t, 0.6, 0.5)) }}>
        {scene.items[0] ?? ""}
      </div>
    </Backdrop>
  );
};

export const SIGNATURE_LAYOUTS = { murCartes: MurCartes, pageProfil: PageProfil, manifeste: Manifeste, chrono: Chrono } as const;

/** Enveloppe d'opacité commune (entrée / sortie de la scène). */
export const signatureOpacity = (scene: PlannedScene, t: number) => sceneEnvelope(t, scene.duration, scene.enter, scene.exit).opacity;
