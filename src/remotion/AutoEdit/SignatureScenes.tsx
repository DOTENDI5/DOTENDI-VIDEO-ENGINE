// Scènes « signature » plein écran (direction artistique DR STUDIO : bleu nuit, or, Cinzel, Cormorant Garamond).
// Inspirées du prompt Prompt Motion n° 2 (« animation 3D continue ») mais adaptées : 3D CSS au lieu de three.js /
// WebGL (déterministe, réaliste sur un portable sans GPU dédié), format vertical, synchronisation sur la parole.
// Chaque valeur est une fonction pure du temps de la scène : même image à l'aperçu et à l'export.
import React from "react";
import { Img } from "remotion";
import { MAX_WALL_CARDS, wallCameraKeys, wallLayout } from "../../editor/card-wall.ts";
import { revealTimes, throughLineAt } from "../../editor/through-line.ts";
import { departureAt } from "../../editor/departure.ts";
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
  { re: /identit|marque|image/i, d: ["M4 5h16v14H4z", "M9 10a2 2 0 1 1 0 .1", "M6.5 15.5c.6-1.6 1.6-2.4 2.5-2.4s1.9.8 2.5 2.4", "M14 10h4", "M14 13h4"] },
  { re: /expert|savoir|compéten|competen/i, d: ["M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"] },
  { re: /valeur|engagement|confiance/i, d: ["M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"] },
  { re: /environ|locaux|bureau|lieu de travail/i, d: ["M4 20V8l8-4 8 4v12", "M9 20v-5h6v5", "M8 10h2", "M14 10h2"] },
  { re: /visage|portrait|photo/i, d: ["M12 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8", "M4.5 20c1.3-3.6 4.2-5.5 7.5-5.5s6.2 1.9 7.5 5.5"] },
  { re: /voix|audio|parole/i, d: ["M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z", "M6 11a6 6 0 0 0 12 0", "M12 17v4"] },
  { re: /vid[ée]o|film/i, d: ["M3 6h13v12H3z", "M16 10l5-3v10l-5-3z"] },
  { re: /histoir|parcours|origine/i, d: ["M4 5c3-1 5-1 8 1v14c-3-2-5-2-8-1z", "M20 5c-3-1-5-1-8 1v14c3-2 5-2 8-1z"] },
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
const ROWS = 5;

export const MurCartes: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const D = scene.duration;
  const gold = style.palette.accent;
  // 1 à 6 cartes (src/editor/card-wall.ts) ; au-delà, le plan signale les éléments non affichés.
  const items = scene.items.slice(0, MAX_WALL_CARDS);
  const { cols: COLS, heroCols: HERO_COLS } = wallLayout(items.length);
  const tt = items.map((_, i) => itemAt(scene, i, 0.6 + i * 1.2));
  const CW = 420 * k;
  const CH = 560 * k;
  const GAP = 48 * k;
  const R = 1500 * k;
  const STEP = 18; // degrés entre deux colonnes : arc ≥ largeur d'une carte (pas de chevauchement)
  // Caméra (plans nommés, enchaînés sans coupe) : macro + mise au point → recul → grue → arrivée sur la dernière carte.
  // La caméra se tourne vers chaque carte au moment où son mot est prononcé (ry = −angle de la carte).
  const face = (i: number) => -HERO_COLS[i] * STEP;
  const cam = wallCameraKeys(tt, D, face);
  const t3 = cam.last;
  const lastHero = items.length - 1;
  const scaled = (ks: readonly (readonly [number, number])[]) => ks.map(([a, b]) => [a, b * k] as const);
  const dist = keys(t, scaled(cam.dist));
  const ry = keys(t, cam.ry);
  const rx = keys(t, cam.rx);
  const lift = keys(t, scaled(cam.lift));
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
      const unhinge = hero === lastHero ? spring((t - t3) * 0.9) : 0;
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
      {/* En-tête = titre de la scène (il était écrit en dur, « il cherche… », jusqu'au 23/10). Vide → pas d'en-tête. */}
      {scene.title ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.12, textAlign: "center", fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 76 * k, color: style.palette.text, opacity: expoOut(p(t, 0.25, 0.4)) }}>
          {scene.title}
        </div>
      ) : null}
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

// ---------------------------------------------------------------- 5. objet conducteur (prompt 8 adapté)
/**
 * Un objet doré (losange) se transforme en carte pour chaque élément, au moment où il est prononcé, puis se
 * referme et laisse son libellé sur un rail : « every scene … a transformation of it » (prompt 8). Rien n'apparaît
 * de rien (l'objet grandit), la caméra pousse en continu, aucune lueur ni fondu enchaîné (interdits du prompt).
 */
export const FilConducteur: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const gold = style.palette.accent;
  const items = scene.items.slice(0, 6);
  const tt = items.map((_, i) => itemAt(scene, i, 0.5 + i * 1.1));
  const st = throughLineAt(t, tt, scene.duration);
  const cx = width / 2;
  const cy = height * 0.5;
  const obj = 92 * k;
  const CW = Math.min(width * 0.78, 760 * k);
  const CH = 520 * k;
  const a = st.active >= 0 ? st.open[st.active] : 0;
  // Interpolation objet (losange doré) → carte (rectangle bleu nuit bordé d'or).
  const w = obj + (CW - obj) * a;
  const h = obj + (CH - obj) * a;
  const label = st.active >= 0 ? items[st.active] : "";
  const [lead, ...rest] = label.split(" ");
  const content = c01((a - 0.55) / 0.45);
  const railY = height * 0.2;
  const chipsShown = items.map((_, i) => st.chip[i]);
  const shownCount = chipsShown.filter((x) => x > 0.01).length;
  return (
    <Backdrop style={style}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${st.push})`, transformOrigin: "50% 50%" }}>
        {scene.title ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.11, textAlign: "center", fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 68 * k, color: style.palette.text, opacity: expoOut(p(t, 0.1, 0.4)) }}>
            {scene.title}
          </div>
        ) : null}
        {/* Rail : chaque élément déjà présenté y reste (lecture prolongée), en deux lignes centrées. */}
        <div style={{ position: "absolute", left: width * 0.08, right: width * 0.08, top: railY, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${18 * k}px ${22 * k}px` }}>
          {items.map((it, i) =>
            chipsShown[i] > 0.01 ? (
              <div key={i} style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 40 * k, letterSpacing: "0.06em", textTransform: "uppercase", color: gold, padding: `${10 * k}px ${20 * k}px`, border: `${2 * k}px solid rgba(232,197,71,0.55)`, borderRadius: 999, opacity: chipsShown[i], transform: `translateY(${(1 - chipsShown[i]) * 40 * k}px) scale(${0.7 + 0.3 * chipsShown[i]})` }}>
                {it.replace(/^(l'|la |le |les |ses |son |sa )/i, "")}
              </div>
            ) : null,
          )}
        </div>
        {/* L'objet conducteur / la carte active. */}
        <div
          style={{
            position: "absolute",
            left: cx - w / 2,
            top: cy - h / 2 + (shownCount ? 60 * k : 0),
            width: w,
            height: h,
            borderRadius: obj * 0.18 + 30 * k * a,
            background: a < 0.5 ? gold : `linear-gradient(160deg, rgba(232,197,71,0.16) 0%, #10295a 55%, #0a1f44 100%)`,
            border: `${(2 + 2 * a) * k}px solid ${gold}`,
            boxShadow: `0 ${24 * k}px ${50 * k}px rgba(2,8,22,0.55)`,
            transform: `rotate(${45 * (1 - a)}deg) scale(${st.objectIn})`,
            overflow: "hidden",
          }}
        >
          {content > 0 ? (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 * k, opacity: content }}>
              <Icon label={label} size={150 * k} color={gold} draw={content} />
              <div style={{ overflow: "hidden", textAlign: "center" }}>
                <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 58 * k, color: style.palette.text, transform: `translateY(${(1 - content) * 70 * k}px)` }}>{rest.length ? lead.toLocaleLowerCase("fr-FR") : ""}</div>
                <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: Math.min(70 * k, (CW * 0.86) / Math.max(1, (rest.length ? rest.join(" ") : lead).length * 0.78)), letterSpacing: "0.04em", color: gold, textTransform: "uppercase", transform: `translateY(${(1 - content) * 70 * k}px)` }}>
                  {rest.length ? rest.join(" ") : lead}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 6. carte de fin : l'objet devient le logo
/**
 * Fin du prompt 8 (« the through-line object becomes the logo and the end card: the name and a one-line call to
 * action ») avec le moment 2D → 3D et le titre final du prompt 20 : l'objet doré pivote en 3D et devient le
 * monogramme (scene.media, sinon « DR » en Cinzel), le nom (scene.title) monte d'un masque, puis le slogan
 * (scene.items) mot par mot sur ses instants prononcés.
 */
export const LogoFin: React.FC<Props & { mediaSrc?: string | null }> = ({ scene, style, t, width, height, k, mediaSrc }) => {
  const gold = style.palette.accent;
  const D = scene.duration;
  const grow = expoOut(p(t, 0, 0.35));
  const flip = inOut(p(t, 0.25, 0.6)); // 0 → 1 : pivot 3D de l'objet vers le logo
  const name = expoOut(p(t, 0.55, 0.4));
  const lines = scene.items.slice(0, 5);
  const rt = revealTimes(lines.length, scene.itemTimes, D);
  const size = 300 * k;
  const cy = height * 0.36;
  const push = 1 + 0.04 * c01(t / Math.max(0.1, D));
  const showLogo = flip >= 0.5;
  return (
    <Backdrop style={style}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: "50% 40%" }}>
        <div style={{ position: "absolute", left: width / 2 - size / 2, top: cy - size / 2, width: size, height: size, perspective: 900 * k }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `scale(${grow * (0.35 + 0.65 * flip)}) rotateY(${showLogo ? (1 - flip) * 180 : flip * 180}deg) rotate(${45 * (1 - flip)}deg)`,
              borderRadius: showLogo ? "50%" : size * 0.12,
              background: showLogo ? "transparent" : gold,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {showLogo ? (
              mediaSrc ? (
                <Img src={mediaSrc} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              ) : (
                <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: size * 0.5, color: gold }}>DR</div>
              )
            ) : null}
          </div>
        </div>
        {scene.title ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: cy + size / 2 + 40 * k, height: 110 * k, overflow: "hidden", textAlign: "center" }}>
            <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 92 * k, letterSpacing: "0.14em", color: style.palette.text, transform: `translateY(${(1 - name) * 110 * k}px)` }}>{scene.title}</div>
          </div>
        ) : null}
        <div style={{ position: "absolute", left: width * 0.08, right: width * 0.08, top: cy + size / 2 + 190 * k, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 * k }}>
          {lines.map((line, i) => {
            const r = expoOut(p(t, rt[i] - 0.05, 0.35));
            const last = i === lines.length - 1;
            return (
              <div key={i} style={{ overflow: "hidden", height: (last ? 84 : 76) * k }}>
                <div style={{ fontFamily: fallbackStack(last ? style.titleFont : style.bodyFont), fontStyle: last ? "normal" : "italic", fontWeight: last ? 700 : 600, fontSize: (last ? 62 : 66) * k, letterSpacing: last ? "0.05em" : 0, textTransform: last ? "uppercase" : "none", color: last ? gold : style.palette.text, transform: `translateY(${(1 - r) * 90 * k}px)`, whiteSpace: "nowrap" }}>
                  {line}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 7. départ : la dépendance à une personne
/**
 * Une silhouette dorée ; les attributs (scene.items sauf le dernier) s'y accrochent par un lien qui se trace, au mot
 * prononcé. Au dernier élément (le départ), la silhouette glisse hors du cadre avec un flou de mouvement, les liens se
 * rompent, les attributs tombent et un contour pointillé vide prend sa place. Transformations de formes (prompt 20),
 * sans fondu enchaîné ni lueur.
 */
export const Depart: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const gold = style.palette.accent;
  const attrs = scene.items.slice(0, -1).slice(0, 4);
  const tt = scene.items.map((_, i) => itemAt(scene, i, 0.6 + i * 1.1));
  const st = departureAt(t, tt.slice(0, attrs.length).concat(tt[scene.items.length - 1] ?? scene.duration * 0.8));
  const cx = width / 2;
  const cy = height * 0.47;
  const S = 300 * k; // hauteur de la silhouette
  const slide = st.leave * width * 0.75;
  // Positions des attributs autour de la silhouette (gauche, droite, bas-gauche, bas-droite).
  const spots = [
    [cx - 330 * k, cy - 170 * k],
    [cx + 330 * k, cy - 70 * k],
    [cx - 300 * k, cy + 190 * k],
    [cx + 300 * k, cy + 260 * k],
  ];
  const lastLabel = scene.items[scene.items.length - 1] ?? "";
  return (
    <Backdrop style={style}>
      {scene.title ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.12, textAlign: "center", fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 68 * k, color: style.palette.text, opacity: expoOut(p(t, 0.1, 0.4)) }}>
          {scene.title}
        </div>
      ) : null}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }} aria-hidden>
        {/* Liens silhouette → attribut : se tracent à l'accroche, se rompent au départ. */}
        {attrs.map((_, i) => {
          const [x, y] = spots[i];
          const a = st.attach[i] ?? 0;
          const broken = 1 - st.leave;
          return <line key={i} x1={cx + slide} y1={cy} x2={cx + (x - cx) * a} y2={cy + (y - cy) * a} stroke={gold} strokeWidth={2.5 * k} strokeDasharray={`${6 * k} ${8 * k}`} opacity={a * broken * 0.8} />;
        })}
        {/* Contour vide laissé par la personne partie. */}
        <g opacity={st.absence} transform={`translate(${cx} ${cy})`}>
          <circle cx={0} cy={-S * 0.28} r={S * 0.17} fill="none" stroke="rgba(154,163,178,0.8)" strokeWidth={3 * k} strokeDasharray={`${10 * k} ${10 * k}`} />
          <path d={`M ${-S * 0.34} ${S * 0.42} Q ${-S * 0.34} ${-S * 0.02} 0 ${-S * 0.02} Q ${S * 0.34} ${-S * 0.02} ${S * 0.34} ${S * 0.42} Z`} fill="none" stroke="rgba(154,163,178,0.8)" strokeWidth={3 * k} strokeDasharray={`${10 * k} ${10 * k}`} />
        </g>
        {/* Silhouette : grandit à l'entrée, glisse hors du cadre au départ. */}
        <g transform={`translate(${cx + slide} ${cy}) scale(${st.enter})`} opacity={1 - st.leave * 0.9} style={{ filter: st.leave > 0 && st.leave < 1 ? `blur(${Math.sin(Math.PI * st.leave) * 10 * k}px)` : undefined }}>
          <circle cx={0} cy={-S * 0.28} r={S * 0.17} fill={gold} />
          <path d={`M ${-S * 0.34} ${S * 0.42} Q ${-S * 0.34} ${-S * 0.02} 0 ${-S * 0.02} Q ${S * 0.34} ${-S * 0.02} ${S * 0.34} ${S * 0.42} Z`} fill={gold} />
        </g>
      </svg>
      {attrs.map((label, i) => {
        const a = st.attach[i] ?? 0;
        const [x, y] = spots[i];
        const drop = st.fall * (220 + i * 40) * k;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y + drop, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * a}) rotate(${st.fall * (i % 2 ? 14 : -12)}deg)`, opacity: a * (1 - st.fall * 0.85), display: "flex", alignItems: "center", gap: 12 * k, padding: `${14 * k}px ${26 * k}px`, borderRadius: 999, border: `${2.5 * k}px solid ${gold}`, background: "rgba(10,31,68,0.85)" }}>
            <Icon label={label} size={52 * k} color={gold} draw={a} />
            <span style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 40 * k, letterSpacing: "0.04em", textTransform: "uppercase", color: style.palette.text, whiteSpace: "nowrap" }}>{label}</span>
          </div>
        );
      })}
      {/* Après le départ : le dernier élément (ex. « … quitte l'entreprise ») s'inscrit sous le contour vide. */}
      <div style={{ position: "absolute", left: 0, right: 0, top: cy + S * 0.62, height: 100 * k, overflow: "hidden", textAlign: "center" }}>
        <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontWeight: 600, fontSize: 64 * k, color: gold, transform: `translateY(${(1 - st.absence) * 100 * k}px)` }}>{lastLabel}</div>
      </div>
    </Backdrop>
  );
};

// ---------------------------------------------------------------- 8. commentaire : le CTA devient une conversation
/**
 * CTA en fenêtre de message. La question finale (uniquement les mots du discours, rien n'est ajouté) s'écrit mot à mot
 * au rythme de la voix dans une bulle ; puis la barre de réponse s'ouvre (curseur qui clignote) et le bouton d'envoi
 * rebondit et émet des ondes : on voit où répondre. `title` = mot clé facultatif mis en or dans la question.
 * Éléments : 1 ou 2 lignes (le temps de la 2e ligne = son mot prononcé).
 */
export const Commentaire: React.FC<Props> = ({ scene, style, t, width, height, k }) => {
  const gold = style.palette.accent;
  const D = scene.duration;
  const lines = scene.items.slice(0, 2);
  const t0 = itemAt(scene, 0, 0.3);
  const t1 = itemAt(scene, 1, Math.min(t0 + 1.1, D * 0.6));
  const words0 = (lines[0] ?? "").split(/\s+/).filter(Boolean);
  const words1 = (lines[1] ?? "").split(/\s+/).filter(Boolean);
  const reveal = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => expoOut(p(t, a + ((b - a) * i) / Math.max(1, n), 0.16)));
  const r0 = reveal(words0.length, t0, Math.max(t0 + 0.2, t1));
  const r1 = reveal(words1.length, t1, Math.max(t1 + 0.4, D - 0.55));
  const key = scene.title.trim().toLocaleLowerCase("fr-FR");
  const isKey = (w: string) => key !== "" && w.toLocaleLowerCase("fr-FR").replace(/[^\p{L}\p{N}'’-]/gu, "") === key;
  const pop = spring((t - 0.02) * 1.4);
  const typingDots = t < t0 + 0.12;
  const tBar = lines.length > 1 ? t1 + 0.1 : t0 + 0.5;
  const tSend = Math.max(tBar + 0.45, D - 1.0);
  const bar = expoOut(p(t, tBar, 0.4));
  const send = spring((t - tSend) * 1.5);
  const push = 1 + 0.045 * inOut(p(t, 0, D));
  const BW = Math.min(width * 0.9, 960 * k);
  const left = (width - BW) / 2;
  const renderWords = (ws: string[], rs: number[]) =>
    ws.map((w, i) => (
      <span key={i} style={{ display: "inline-block", marginRight: 18 * k, opacity: rs[i], transform: `translateY(${(1 - rs[i]) * 22 * k}px)`, color: isKey(w) ? gold : style.palette.text, fontWeight: isKey(w) ? 700 : 600 }}>
        {w}
      </span>
    ));
  return (
    <Backdrop style={style}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: "50% 45%" }}>
        {/* Expéditeur : monogramme DR (identité, pas du texte du discours) */}
        <div style={{ position: "absolute", left, top: height * 0.25, display: "flex", alignItems: "center", gap: 22 * k, opacity: c01(pop) }}>
          <div style={{ width: 112 * k, height: 112 * k, borderRadius: "50%", background: gold, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 46 * k, color: style.palette.background }}>DR</div>
          <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: 700, fontSize: 40 * k, letterSpacing: "0.14em", color: style.palette.text }}>DR STUDIO</div>
        </div>
        {/* Bulle : la question s'écrit */}
        <div style={{ position: "absolute", left, top: height * 0.25 + 150 * k, width: BW, minHeight: 470 * k, boxSizing: "border-box", padding: `${46 * k}px ${50 * k}px`, borderRadius: `${52 * k}px ${52 * k}px ${52 * k}px ${10 * k}px`, background: "linear-gradient(160deg, #17387a, #0f2a5c)", border: `${3.5 * k}px solid ${gold}`, boxShadow: `0 ${24 * k}px ${60 * k}px rgba(0,0,0,0.45)`, transform: `scale(${0.82 + 0.18 * pop})`, transformOrigin: "0% 0%", opacity: c01(pop * 1.4) }}>
          {typingDots ? (
            <div style={{ display: "flex", gap: 16 * k, height: 110 * k, alignItems: "center" }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 24 * k, height: 24 * k, borderRadius: "50%", background: gold, transform: `translateY(${-Math.abs(Math.sin(t * 9 - i * 0.7)) * 16 * k}px)` }} />
              ))}
            </div>
          ) : (
            <div style={{ fontFamily: fallbackStack(style.bodyFont), fontStyle: "italic", fontSize: 96 * k, lineHeight: 1.2 }}>
              <div>{renderWords(words0, r0)}</div>
              <div>{renderWords(words1, r1)}</div>
            </div>
          )}
        </div>
        {/* Barre de réponse + bouton d'envoi : le geste attendu devient visible */}
        <div style={{ position: "absolute", left, top: height * 0.25 + 150 * k + 470 * k + 150 * k, width: BW, height: 140 * k, boxSizing: "border-box", borderRadius: 999, border: `${3.5 * k}px solid ${gold}`, background: "rgba(8,22,52,0.9)", opacity: bar, transform: `translateY(${(1 - bar) * 40 * k}px)`, display: "flex", alignItems: "center", paddingLeft: 48 * k }}>
          <div style={{ width: 5 * k, height: 62 * k, background: gold, opacity: Math.floor(t * 2.4) % 2 === 0 ? 1 : 0.15 }} />
          <div style={{ position: "absolute", right: 16 * k, top: "50%", width: 108 * k, height: 108 * k, marginTop: -54 * k }}>
            {send > 0 &&
              [0, 1].map((i) => {
                const ph = ((t - tSend - i * 0.35) % 0.9) / 0.9;
                return t - tSend - i * 0.35 > 0 ? <div key={i} style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `${4 * k}px solid ${gold}`, transform: `scale(${1 + ph * 1.1})`, opacity: 0.8 * (1 - ph) }} /> : null;
              })}
            <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: gold, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${1 + 0.18 * c01(send) + 0.1 * (send - c01(send))})` }}>
              <svg width={52 * k} height={52 * k} viewBox="0 0 24 24" aria-hidden>
                <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke={style.palette.background} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </Backdrop>
  );
};

export const SIGNATURE_LAYOUTS = { murCartes: MurCartes, pageProfil: PageProfil, manifeste: Manifeste, chrono: Chrono, filConducteur: FilConducteur, logoFin: LogoFin, depart: Depart, commentaire: Commentaire } as const;

/** Enveloppe d'opacité commune (entrée / sortie de la scène). */
export const signatureOpacity = (scene: PlannedScene, t: number) => sceneEnvelope(t, scene.duration, scene.enter, scene.exit).opacity;
