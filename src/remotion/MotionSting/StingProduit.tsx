// Prototype « Sting produit » 2D (12 s, 1080×1080, 30 i/s), inspiré de la référence 3 de la Motion Library.
// NON généralisé : composition autonome, qui ne passe pas par ScenesLayer et ne change rien au montage automatique.
// Chaque valeur est une fonction continue de l'image (tables dans src/motion/presets/sting-produit.ts, testées).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { motionFontFaces } from "../../motion/library.ts";
import {
  STING_DEFAULT_TEXTS, STING_PALETTE as P, type StingTexts, easeIn, easeInOut, easeOut, expoOut, kf, linear, lockupScale,
  FLASH_MAX, pageBlur, pageOffset, phrasePosition, shotAt, typedChars, wrapWithPhrase,
} from "../../motion/presets/sting-produit.ts";
import { AssetFonts } from "../AutoEdit/AssetFonts.tsx";
import type { MediaBase } from "../AutoEdit/media.ts";

export type StingProduitProps = { texts?: Partial<StingTexts>; media?: MediaBase };

const NO_SERVER: MediaBase = { project: "", builtin: "" };
const FONT = "Archivo, Arial, sans-serif";
const abs: React.CSSProperties = { position: "absolute" };
const FLASH = "#E4F4FE";

// ---------------------------------------------------------------- briques

/** Flou directionnel (SVG, écarts x / y séparés) : le flou suit la vitesse et la direction du mouvement. */
const Smear: React.FC<{ id: string; x?: number; y?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ id, x = 0, y = 0, style, children }) => {
  const on = x > 0.05 || y > 0.05;
  return (
    <>
      {on ? (
        <svg width={0} height={0} style={abs} aria-hidden>
          <defs>
            <filter id={id} x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation={`${x.toFixed(2)} ${y.toFixed(2)}`} />
            </filter>
          </defs>
        </svg>
      ) : null}
      <div style={{ ...abs, inset: 0, filter: on ? `url(#${id})` : undefined, ...style }}>{children}</div>
    </>
  );
};

/** Flèche de curseur (pointe en haut à gauche, en (x, y)) ; rotation et échelle autour de la pointe. */
const Cursor: React.FC<{ x: number; y: number; rot?: number; scale?: number; opacity?: number }> = ({ x, y, rot = 0, scale = 1, opacity = 1 }) => (
  <svg
    width={32}
    height={39}
    viewBox="0 0 32 39"
    style={{ ...abs, left: x - 3, top: y - 2, transform: `rotate(${rot}deg) scale(${scale})`, transformOrigin: "3px 2px", overflow: "visible", opacity, filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.28))" }}
  >
    <path d="M3 2 L3 31 L10 24.5 L15 36 L20.5 33.6 L15.6 22.4 L25 22 Z" fill="#000" stroke="#fff" strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

/** Marque DR STUDIO (monogramme + point jaune) — propre au studio, aucune marque tierce. */
const Mark: React.FC<{ size: number; color: string; dot?: string }> = ({ size, color, dot = P.jaune }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: "block" }}>
    <path d="M18 30 V18 H30 M70 18 H82 V30 M82 70 V82 H70 M30 82 H18 V70" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    <text x={49} y={63} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill={color} letterSpacing={-1}>
      DR
    </text>
    <circle cx={74} cy={40} r={5} fill={dot} />
  </svg>
);

/** Visuels de couverture : dégradés calculés (aucune image, aucun texte incrusté). */
const COVERS = [
  `radial-gradient(circle at 76% 28%, ${P.cyan} 0%, rgba(60,200,240,0) 46%), radial-gradient(circle at 18% 82%, ${P.jaune} 0%, rgba(255,210,63,0) 36%), linear-gradient(135deg, ${P.nuitClair}, ${P.bleu})`,
  `radial-gradient(circle at 28% 30%, ${P.ciel[1]} 0%, rgba(108,147,201,0) 52%), radial-gradient(circle at 82% 76%, ${P.cyan} 0%, rgba(60,200,240,0) 40%), linear-gradient(160deg, ${P.nuit}, ${P.nuitClair})`,
  `radial-gradient(circle at 66% 40%, ${P.jaune} 0%, rgba(255,210,63,0) 30%), radial-gradient(circle at 20% 20%, ${P.cyan} 0%, rgba(60,200,240,0) 34%), linear-gradient(200deg, ${P.bleu}, ${P.nuit})`,
];
const LineArt: React.FC<{ w: number; h: number; o?: number }> = ({ w, h, o = 0.35 }) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ ...abs, left: 0, top: 0 }} aria-hidden>
    <g fill="none" stroke="#fff" strokeOpacity={o} strokeWidth={2}>
      <circle cx={w * 0.62} cy={h * 0.55} r={Math.min(w, h) * 0.42} />
      <circle cx={w * 0.62} cy={h * 0.55} r={Math.min(w, h) * 0.24} />
      <line x1={0} y1={h * 0.55} x2={w} y2={h * 0.55} />
      <line x1={w * 0.62} y1={0} x2={w * 0.62} y2={h} />
    </g>
  </svg>
);
const Cover: React.FC<{ i: number; w: number; h: number; radius: number; style?: React.CSSProperties }> = ({ i, w, h, radius, style }) => (
  <div style={{ ...abs, width: w, height: h, borderRadius: radius, overflow: "hidden", background: COVERS[i % COVERS.length], ...style }}>
    <LineArt w={w} h={h} />
  </div>
);

// ---------------------------------------------------------------- S1 en-tête + fenêtre + clic (f0–71)

const ShotEntete: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const lockY = f <= 37 ? kf(f, [[0, 932], [2, 776], [5, 683], [10, 608], [24, 546], [37, 536]], easeOut) : 536 - (f - 37);
  const speed = Math.abs(lockY - (f <= 37 ? kf(f - 1, [[0, 932], [2, 776], [5, 683], [10, 608], [24, 546], [37, 536]], easeOut) : 536 - (f - 38)));
  const s = lockupScale(t.produit, t.pastille);
  const zoom = f <= 61 ? kf(f, [[46, 1], [60, 1.2]], easeInOut) : kf(f, [[61, 1.2], [71, 1.04]], easeIn);
  const winO = kf(f, [[14, 0], [15, 0.53], [19, 0.7], [24, 1]]);
  // Curseur : glisse en ralentissant, se tourne vers sa cible, plonge sur le disque, grossit au survol, presse.
  const cx = f <= 44 ? kf(f, [[27, 891], [44, 770]], expoOut) : kf(f, [[44, 770], [56, 629], [59, 587], [71, 555]], easeInOut);
  const cy = f <= 44 ? kf(f, [[27, 393], [44, 383]], expoOut) : kf(f, [[44, 383], [56, 564 - (56 - 37)], [59, 546 - (59 - 37)], [71, 531 - (71 - 37)]], easeInOut);
  const cRot = kf(f, [[47, 0], [51, -78], [58, -30]], easeInOut);
  const cScale = kf(f, [[56, 1], [61, 1.55]], easeOut) * kf(f, [[69, 1], [71, 0.85]], linear);
  const ring = kf(f, [[53, 0], [59, 1]], easeOut);
  return (
    <AbsoluteFill style={{ background: P.page }}>
      <AbsoluteFill style={{ background: P.brume, opacity: kf(f, [[0, 1], [28, 0]], easeOut) }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 30% at 50% 100%, ${P.sol} 0%, rgba(220,235,251,0) 100%)` }} />
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "540px 540px" }}>
        {/* Fenêtre de l'application : entre en fondu étagé autour de l'en-tête. */}
        <div style={{ ...abs, left: 408, top: 405, width: 900, height: 900, borderRadius: 93, background: "#FCFDFF", border: "1px solid #E4EAF3", boxShadow: "0 30px 80px rgba(10,31,68,0.10)", opacity: winO, overflow: "hidden" }}>
          <div style={{ ...abs, left: 0, top: 0, right: 0, height: 240, background: "#F1F6FF" }} />
          <div style={{ ...abs, left: 0, right: 0, bottom: 0, height: 400, background: `radial-gradient(ellipse 80% 60% at 40% 100%, ${P.sol}, rgba(220,235,251,0))` }} />
          <div style={{ ...abs, left: 66, top: 26, width: 420, height: 46, borderRadius: 23, background: "#FFFFFF", border: "1px solid #E1E8F2" }}>
            <div style={{ ...abs, left: 18, top: 13, width: 18, height: 18, borderRadius: 9, border: `3px solid ${P.gris}` }} />
            <div style={{ ...abs, left: 50, top: 19, width: 150, height: 8, borderRadius: 4, background: "#E3E8F0" }} />
          </div>
          {[334, 495].map((top, i) => (
            <div key={top} style={{ ...abs, left: 105, top, width: 58, height: 58, borderRadius: 18, background: i ? "#EEF2F8" : P.nuit, opacity: i ? 0.6 : 1 }}>
              <div style={{ ...abs, left: 17, top: 17, width: 24, height: 24, borderRadius: 6, border: `3px solid ${i ? P.gris : "#fff"}` }} />
            </div>
          ))}
          <div style={{ ...abs, left: 356, top: 295, width: 470, height: 520, borderRadius: 40, background: "#fff", border: "1px solid #E6ECF4", overflow: "hidden" }}>
            <Cover i={0} w={470} h={250} radius={0} />
            <div style={{ ...abs, left: 32, top: 280, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: P.encre }}>Motion Library</div>
            <div style={{ ...abs, left: 32, top: 328, fontFamily: FONT, fontWeight: 400, fontSize: 24, color: "#8B93A1" }}>Cours · 8 leçons</div>
          </div>
        </div>
        {/* Halo de glace autour du disque au survol. */}
        <div style={{ ...abs, left: 540 - 87, top: lockY - 87, width: 174, height: 174, borderRadius: 87, background: "radial-gradient(circle, #F7FEFF 55%, #D5F3FF 75%, rgba(213,243,255,0) 100%)", opacity: ring }} />
        {/* En-tête : disque + nom + pastille, monte de la brume en ralentissant. */}
        <Smear id="s1-lock" y={Math.min(14, speed * 0.18)}>
          <div style={{ ...abs, left: 474, top: lockY - 66, height: 132, display: "flex", alignItems: "center", transform: `scale(${s})`, transformOrigin: "0 50%" }}>
            <div style={{ width: 132, height: 132, borderRadius: 66, background: "#FBFCFE", border: "1px solid #E8E8EA", boxShadow: "0 8px 24px rgba(10,31,68,0.10)", display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
              <Mark size={92} color={P.nuit} />
            </div>
            <div style={{ marginLeft: 26, fontFamily: FONT, fontWeight: 600, fontSize: 60, color: P.encre, whiteSpace: "nowrap", opacity: kf(f, [[1, 0], [2, 1]]), filter: `blur(${kf(f, [[2, 10], [10, 0]], easeOut)}px)` }}>{t.produit}</div>
            <div style={{ marginLeft: 22, padding: "10px 24px", borderRadius: 40, background: "#1C2230", color: "#fff", fontFamily: FONT, fontWeight: 600, fontSize: 30, whiteSpace: "nowrap", opacity: kf(f, [[3, 0], [5, 1]]), filter: `blur(${kf(f, [[4, 16], [14, 0]], easeOut)}px)`, transform: `translateX(${kf(f, [[4, 15], [14, 0]], expoOut)}px)` }}>{t.pastille}</div>
          </div>
        </Smear>
        {f >= 27 ? <Cursor x={cx} y={cy} rot={cRot} scale={cScale} opacity={kf(f, [[27, 0], [29, 1]])} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- S2 icône + orbite (f72–100)

const SQUARES = [
  { color: "#FFFFFF", angle: 180 },
  { color: P.bleu, angle: 270 },
  { color: P.cyan, angle: 0 },
  { color: P.jaune, angle: 90 },
];
const ShotIcone: React.FC<{ f: number }> = ({ f }) => {
  const icon = f <= 14 ? kf(f, [[0, 276], [14, 178]], expoOut) : kf(f, [[16, 178], [28, 40]], easeIn);
  const halo = kf(f, [[3, 240], [14, 326]], easeOut) * kf(f, [[16, 1], [28, 0.2]], easeIn);
  const orbitR = kf(f, [[0, 430], [14, 216]], expoOut);
  const spin = kf(f, [[0, 210], [14, 0]], expoOut); // sens antihoraire, ralentit jusqu'à la croix
  const row = kf(f, [[16, 0], [28, 1]], easeIn);
  const sq = kf(f, [[16, 92], [28, 30]], easeIn);
  return (
    <AbsoluteFill style={{ background: P.page, filter: `blur(${kf(f, [[16, 0.3], [28, 6]], easeIn)}px)` }}>
      <div style={{ ...abs, left: 540 - halo / 2, top: 540 - halo / 2, width: halo, height: halo, borderRadius: halo, background: "#E9ECF0", opacity: kf(f, [[2, 0], [5, 1]]) }} />
      {SQUARES.map((s, i) => {
        const a = ((s.angle + spin) * Math.PI) / 180;
        const ox = 540 + Math.cos(a) * orbitR;
        const oy = 540 + Math.sin(a) * orbitR;
        // Rangée finale à droite de l'icône ; le carré blanc glisse derrière elle.
        const rx = i === 0 ? 540 : 540 + icon / 2 + 14 + (i - 0.5) * (sq + 10);
        const x = ox + (rx - ox) * row;
        const y = oy + (540 - oy) * row;
        return (
          <div key={s.color} style={{ ...abs, left: x - sq / 2, top: y - sq / 2, width: sq, height: sq, borderRadius: (sq * 26) / 92, background: s.color, border: i === 0 ? "1px solid #E3E8EF" : undefined, boxShadow: "0 6px 16px rgba(10,31,68,0.12)", zIndex: i === 0 ? 0 : 2, transform: `rotate(${spin * 0.5}deg)` }} />
        );
      })}
      <div style={{ ...abs, zIndex: 1, left: 540 - icon / 2, top: 540 - icon / 2, width: icon, height: icon, borderRadius: icon * 0.28, background: `linear-gradient(160deg, ${P.nuitClair}, ${P.nuit})`, boxShadow: "0 16px 40px rgba(10,31,68,0.30)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Mark size={icon * 0.72} color="#FFFFFF" />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- S3 barre + saisie du prompt (f101–158)

const Wallpaper: React.FC<{ left: number; top: number; style?: React.CSSProperties }> = ({ left, top, style }) => (
  <div style={{ ...abs, left, top, width: 1500, height: 900, background: `linear-gradient(180deg, ${P.ciel[0]}, ${P.ciel[1]})`, overflow: "hidden", ...style }}>
    <div style={{ ...abs, left: 1040, top: -200, width: 600, height: 600, borderRadius: 300, background: `radial-gradient(circle, rgba(60,200,240,0.55), rgba(60,200,240,0))` }} />
    <svg width={1500} height={900} style={{ ...abs, left: 0, top: 0 }} aria-hidden>
      <g fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={2}>
        <circle cx={760} cy={430} r={330} />
        <line x1={0} y1={250} x2={1500} y2={250} />
        <line x1={0} y1={640} x2={1500} y2={640} />
        <line x1={1010} y1={0} x2={1010} y2={900} />
      </g>
      <path d="M1010 222 L1018 242 L1038 250 L1018 258 L1010 278 L1002 258 L982 250 L1002 242 Z" fill="#fff" fillOpacity={0.9} />
    </svg>
  </div>
);

const ShotPrompt: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const pan = kf(f, [[14, 0], [29, 125]], easeInOut);
  const drift = f <= 35 ? 0 : -0.55 * (f - 35) ** 2;
  const speed = f <= 35 ? 0 : 1.1 * (f - 35);
  const enterBlur = kf(f, [[0, 3], [9, 0]], easeOut);
  // Boîte de verre : jaillit sous la marque, dépasse (744 px) puis se pose à 726×228.
  const markX = 557 + pan;
  const bw = kf(f, [[15, 60], [22, 610], [25, 744], [30, 716], [34, 730], [37, 726]], easeInOut);
  const bh = kf(f, [[15, 24], [25, 238], [31, 222], [37, 228]], easeInOut);
  const bcx = kf(f, [[15, markX], [30, 559]], easeOut);
  const bLeft = bcx - bw / 2;
  const bTop = 568;
  const n = typedChars(f, t.prompt.length);
  const cursorY = f <= 10 ? kf(f, [[1, 1150], [10, 507]], expoOut) : 507;
  return (
    <AbsoluteFill style={{ background: P.page }}>
      <Smear id="s3-drift" y={Math.min(8, speed * 0.3)} style={{ transform: `translateY(${drift}px)` }}>
        <AbsoluteFill style={{ filter: enterBlur > 0.05 ? `blur(${enterBlur}px)` : undefined }}>
          <div style={{ ...abs, left: 0, top: 0, width: 1080, height: 1500, transform: `translateX(${pan}px)` }}>
            <div style={{ ...abs, left: -200, top: 425, width: 1500, height: 50, background: "#0B0B0D", borderTop: "2px solid #686866" }} />
            <div style={{ ...abs, left: -200, top: 477, width: 1500, height: 61, background: P.nuit }} />
            <div style={{ ...abs, left: 60, top: 491, fontFamily: FONT, fontWeight: 600, fontSize: 26, color: "#fff", whiteSpace: "nowrap", wordSpacing: 18 }}>Fichier Montage Export</div>
            <div style={{ ...abs, left: 531, top: 481, width: 53, height: 53 }}>
              <Mark size={53} color="#FFFFFF" />
            </div>
            {[P.bleu, P.cyan, P.jaune].map((c, i) => (
              <div key={c} style={{ ...abs, left: 612 + i * 49 - 18, top: 489, width: 36, height: 36, borderRadius: 18, background: c }} />
            ))}
            <Wallpaper left={-200} top={538} />
            <Cursor x={557} y={cursorY} rot={8} scale={kf(f, [[12, 1], [14, 0.85], [17, 1]])} opacity={f >= 1 ? 1 : 0} />
          </div>
          {/* Verre dépoli : copie floutée et éclaircie du fond, découpée à la forme de la boîte. */}
          {f >= 15 ? (
            <div style={{ ...abs, left: bLeft, top: bTop, width: bw, height: bh, borderRadius: 60, overflow: "hidden", boxShadow: "0 24px 60px rgba(10,31,68,0.35)", opacity: kf(f, [[15, 0], [17, 1]]) }}>
              <Wallpaper left={-200 + pan - bLeft} top={538 - bTop} style={{ filter: "blur(22px)" }} />
              <div style={{ ...abs, inset: 0, background: "linear-gradient(180deg, rgba(255,255,255,0.86), rgba(236,245,255,0.74))", borderRadius: 60, borderTop: "2px solid rgba(255,255,255,0.95)" }} />
              <div style={{ ...abs, left: 44, top: 46, fontFamily: FONT, fontWeight: 500, fontSize: 40, color: P.nuit, whiteSpace: "nowrap", display: "flex", alignItems: "center" }}>
                {t.prompt.slice(0, n)}
                <span style={{ display: "inline-block", width: 3, height: 46, marginLeft: 3, background: P.bleu }} />
              </div>
              <svg width={200} height={40} style={{ ...abs, left: 40, top: bh - 72 }} aria-hidden>
                <g fill="none" stroke={P.nuit} strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round">
                  <path d="M20 8 V32 M8 20 H32" />
                  <rect x={62} y={8} width={28} height={24} rx={6} />
                  <circle cx={72} cy={17} r={3} />
                  <rect x={128} y={6} width={14} height={20} rx={7} />
                  <path d="M124 22 Q135 34 146 22 M135 30 V35" />
                </g>
              </svg>
              <div style={{ ...abs, left: bw - 51 - 30, top: bh - 51 - 26, width: 51, height: 51, borderRadius: 26, background: P.bleu, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
                  <path d="M12 19 V5 M5 12 L12 5 L19 12" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          ) : null}
        </AbsoluteFill>
      </Smear>
      {/* Teinte de sortie plafonnée : la scène reste lisible jusqu'à la coupe (0,9 donnait une image presque vide à f158). */}
      <AbsoluteFill style={{ background: FLASH, opacity: kf(f, [[53, 0], [57, FLASH_MAX.sortie]], easeIn) }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- S4 page réponse (f159–186), S5 carte (f187–214)

const BODY_SIZE = 47;
const LINE = 58;
const FIL_H = 32;
const TITLE_H = 78;
const AnswerPage: React.FC<{ t: StingTexts; offset: number }> = ({ t, offset }) => {
  const lines = wrapWithPhrase(t.corps, t.phraseCle, 33);
  return (
    <div style={{ ...abs, left: 120, top: 150 + offset, width: 860 }}>
      <div style={{ height: FIL_H, lineHeight: `${FIL_H}px`, fontFamily: FONT, fontWeight: 500, fontSize: 26, color: "#9AA1AD", whiteSpace: "nowrap" }}>{t.fil}</div>
      <div style={{ marginTop: 22, height: TITLE_H, lineHeight: `${TITLE_H}px`, fontFamily: FONT, fontWeight: 700, fontSize: 64, color: P.encre, letterSpacing: -1, whiteSpace: "nowrap" }}>{t.titrePage}</div>
      <div style={{ marginTop: 36 }}>
        {lines.map((line, li) => (
          <div key={li} style={{ height: LINE, lineHeight: `${LINE}px`, fontFamily: FONT, fontSize: BODY_SIZE, whiteSpace: "nowrap", color: P.gris, fontWeight: 400 }}>
            {line.map((tok, ti) => (
              <span key={ti} style={tok.trimStart() === t.phraseCle ? { color: "#000", fontWeight: 600 } : undefined}>
                {tok}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
/** Position à l'écran (offset nul) du dessous de la phrase clé : hauteurs de ligne fixées, donc exactes. */
const phraseAnchor = (t: StingTexts) => {
  const pos = phrasePosition(wrapWithPhrase(t.corps, t.phraseCle, 33), t.phraseCle);
  if (!pos) return { x: 450, y: 591 };
  const em = BODY_SIZE * 0.52;
  return { x: 120 + (pos.charsBefore + t.phraseCle.length / 2) * em, y: 150 + FIL_H + 22 + TITLE_H + 36 + pos.line * LINE + LINE - 2 };
};

const ShotReponse: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const off = pageOffset(f);
  const a = phraseAnchor(t);
  const cx = a.x + (f > 21 ? (f - 21) * 2.5 : 0);
  return (
    <AbsoluteFill style={{ background: P.page }}>
      <Smear id="s4-page" y={pageBlur(f)}>
        <AnswerPage t={t} offset={off} />
      </Smear>
      <Cursor x={cx} y={a.y + off} rot={22} />
      {/* Flash au raccord, léger : la page floue se lit dès f159 (avant : aplat bleu qui effaçait tout). */}
      <AbsoluteFill style={{ background: FLASH, opacity: kf(f, [[0, FLASH_MAX.entree], [4, 0]], easeOut) }} />
    </AbsoluteFill>
  );
};

const ShotCarte: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const coverTop = f <= 18 ? kf(f, [[0, 642], [4, 456], [9, 395], [13, 369], [18, 348]], easeOut) : 348 - (f - 18) * 4;
  const exit = kf(f, [[20, 0], [27, 1]], easeIn);
  const top = coverTop - 24 - exit * 60;
  return (
    <AbsoluteFill style={{ background: P.page, filter: `blur(${kf(f, [[20, 0], [21, 1], [27, 7]], easeIn)}px)` }}>
      <AbsoluteFill style={{ filter: `blur(${kf(f, [[0, 0], [8, 2.5]], easeOut)}px)` }}>
        <AnswerPage t={t} offset={-6 - f * 0.5} />
      </AbsoluteFill>
      <Smear id="s5-card" y={kf(f, [[0, 2], [2, 3.8], [14, 0]])}>
        <div style={{ ...abs, left: 203, top, width: 675, height: 900, borderRadius: 64, background: "#fff", boxShadow: "0 -10px 60px rgba(10,31,68,0.18)", transform: `scale(${1 - 0.05 * exit})`, transformOrigin: "50% 0" }}>
          <div style={{ ...abs, left: 337 - 40, top: 9, width: 80, height: 7, borderRadius: 4, background: "#E2E6EC" }} />
          <Cover i={0} w={627} h={536} radius={44} style={{ left: 24, top: 24 }} />
          <div style={{ ...abs, left: 40, top: 584, fontFamily: FONT, fontWeight: 600, fontSize: 38, color: "#000" }}>{t.carteTitre}</div>
          <div style={{ ...abs, left: 40, top: 634, fontFamily: FONT, fontWeight: 400, fontSize: 23, color: "#8B93A1" }}>{t.carteSous}</div>
        </div>
      </Smear>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- S6 deux cartes (f215–244)

const CARD_W = 538;
const CARD_H = 348;
const GlassCard: React.FC<{ i: number; title: string; module: string }> = ({ i, title, module }) => {
  // Taille ajustée à la largeur de la carte (Archivo 900 ≈ 0,66 em par lettre) : le titre est coupé par le bas, jamais à droite.
  const size = Math.min(200, (CARD_W - 44) / Math.max(1, title.length * 0.66));
  return (
  <div style={{ ...abs, left: 0, top: 0, width: CARD_W, height: CARD_H, borderRadius: 57, overflow: "hidden", boxShadow: "0 24px 60px rgba(10,31,68,0.22)" }}>
    <Cover i={i} w={CARD_W} h={CARD_H} radius={0} />
    <div style={{ ...abs, left: 26, top: 26, padding: "8px 20px", borderRadius: 30, background: "rgba(255,255,255,0.28)", border: "1px solid rgba(255,255,255,0.55)", fontFamily: FONT, fontWeight: 600, fontSize: 24, color: "#fff" }}>{module}</div>
    <div style={{ ...abs, right: 26, top: 24, width: 50, height: 50, borderRadius: 25, background: "rgba(255,255,255,0.28)", border: "1px solid rgba(255,255,255,0.55)", color: "#fff", fontFamily: FONT, fontWeight: 800, fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: 1 }}>•••</div>
    {/* Titre géant en verre dépoli : copie éclaircie du visuel, découpée aux lettres, coupée par le bas de la carte. */}
    <div
      style={{
       ...abs, left: 22, bottom: -size * 0.29, fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.03, whiteSpace: "nowrap",
        backgroundImage: `linear-gradient(rgba(255,255,255,0.6), rgba(255,255,255,0.6)), ${COVERS[i % COVERS.length]}`,
        backgroundSize: `${CARD_W}px ${CARD_H}px`, backgroundPosition: `-22px ${-(CARD_H - size * 0.71)}px`,
        WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextStroke: "1.5px rgba(255,255,255,0.8)",
      }}
    >
      {title}
    </div>
  </div>
  );
};

const ShotCartes: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const out = f <= 23 ? 0 : 1.6 * (f - 23) ** 2;
  const drift = f <= 15 ? 0 : (Math.min(f, 23) - 15) * 3 + out;
  const blurIn = kf(f, [[0, 12], [9, 0]], easeOut);
  const blurOut = kf(f, [[23, 0], [29, 9]], easeIn);
  const topY = kf(f, [[0, 264], [15, 168]], expoOut) - drift;
  const topS = kf(f, [[0, 1.08], [15, 1]], expoOut);
  const botY = kf(f, [[3, 927], [18, 552]], expoOut) - drift;
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <Smear id="s6-cards" x={0} y={blurIn + blurOut + (out ? Math.min(10, 3.2 * (f - 23)) : 0)}>
        <div style={{ ...abs, left: 540 - CARD_W / 2, top: botY }}>
          <GlassCard i={2} title={t.carte2} module={t.module2} />
        </div>
        <div style={{ ...abs, left: 540 - CARD_W / 2, top: topY, transform: `scale(${topS})`, transformOrigin: "50% 50%" }}>
          <GlassCard i={1} title={t.carte1} module={t.module1} />
        </div>
      </Smear>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- S7 disque logo (f245–300), S8 carte de fin (f301–359)

const ShotDisque: React.FC<{ f: number }> = ({ f }) => {
  const cy = kf(f, [[0, 653], [5, 575], [10, 552], [24, 540]], expoOut);
  const d = kf(f, [[42, 168], [55, 123]], easeIn); // seule image figée du film : f24–42 (f269–287)
  return (
    <AbsoluteFill style={{ background: P.page }}>
      <Smear id="s7-disc" y={kf(f, [[0, 14], [4, 0]], easeOut)}>
        <div style={{ ...abs, left: 540 - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: d, background: "#F3F5F8", border: "1px solid #E6E9EE", boxShadow: "0 18px 40px rgba(10,31,68,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Mark size={d * 0.66} color={P.nuit} />
        </div>
      </Smear>
    </AbsoluteFill>
  );
};

const WORD_W: readonly (readonly [number, number])[] = [[0, 1650], [1, 1350], [2, 1110], [3, 1049], [8, 734], [10, 678], [19, 563], [41, 516], [49, 492], [54, 450], [58, 267]];
const ShotFin: React.FC<{ f: number; t: StingTexts }> = ({ f, t }) => {
  const base = 516;
  const size = Math.min(120, base / Math.max(1, t.signature.length * 0.62));
  const s = kf(f, WORD_W) / base;
  const smear = kf(f, [[0, 34], [3, 10], [8, 0]], easeOut);
  const blur = kf(f, [[49, 0], [58, 3.5]], easeIn);
  const word = (scale: number, opacity: number, key: string, glow = true) => (
    <div key={key} style={{ ...abs, left: 0, right: 0, top: 540 - size * 0.6, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: size, lineHeight: 1.2, color: "#F3F3F5", whiteSpace: "nowrap", opacity, transform: `scale(${scale})`, transformOrigin: "50% 50%", textShadow: glow ? "0 0 6px rgba(255,255,255,0.55), 0 0 48px rgba(170,200,255,0.35)" : undefined }}>
      {t.signature}
    </div>
  );
  // Traînée de zoom : copies agrandies et estompées du mot pendant les premières images.
  const streaks = f < 6 ? Array.from({ length: 24 }, (_, i) => word(s * (1 + (i + 1) * 0.012 * (6 - f)), 0.07 * (1 - i / 24) * (1 - f / 6), `z${i}`, false)) : [];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #27282C 0%, #121215 45%, #020204 100%)" }}>
      <Smear id="s8-word" x={smear} y={blur}>
        {streaks}
        {word(s, 1, "w")}
      </Smear>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- composition

export const StingProduit: React.FC<StingProduitProps> = ({ texts, media = NO_SERVER }) => {
  const frame = useCurrentFrame();
  const t: StingTexts = { ...STING_DEFAULT_TEXTS, ...texts };
  const { shot, local } = shotAt(frame);
  return (
    <AbsoluteFill style={{ background: P.page, overflow: "hidden" }}>
      <AssetFonts faces={motionFontFaces(["Archivo"])} media={media} />
      {shot === "entete" ? <ShotEntete f={local} t={t} /> : null}
      {shot === "icone" ? <ShotIcone f={local} /> : null}
      {shot === "prompt" ? <ShotPrompt f={local} t={t} /> : null}
      {shot === "reponse" ? <ShotReponse f={local} t={t} /> : null}
      {shot === "carte" ? <ShotCarte f={local} t={t} /> : null}
      {shot === "cartes" ? <ShotCartes f={local} t={t} /> : null}
      {shot === "disque" ? <ShotDisque f={local} /> : null}
      {shot === "fin" ? <ShotFin f={local} t={t} /> : null}
    </AbsoluteFill>
  );
};
