import React from "react";
import { AbsoluteFill, Img, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { safeAreaFor } from "../../editor/design-system.ts";
import { charWidthEm, fallbackStack, fitTitleSize, itemReveal, clampItemScale, keepNumbersTogether, listContentWidth, listItemPreferredSize, readableOn, sceneEnvelope } from "../../editor/scenes.ts";
import type { PlannedScene, SceneStyle } from "../../editor/types.ts";
import { SIGNATURE_LAYOUTS } from "./SignatureScenes.tsx";
import { type MediaBase, mediaUrl } from "./media.ts";

/** Réduction d'un élément déjà lu de la liste synchronisée. */
const PAST_SHRINK = 0.12;

let measureCtx: CanvasRenderingContext2D | null | undefined;
/** Largeur réelle d'un texte (canvas de Chrome, polices déjà chargées par AssetFonts) ; estimation sans document. */
const textWidth = (text: string, family: string, weight: number | string, size: number, em: number) => {
  if (measureCtx === undefined) measureCtx = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * em * size;
  measureCtx.font = `${weight} ${size}px ${fallbackStack(family)}`;
  return measureCtx.measureText(text).width;
};

type Ctx = { k: number; width: number; height: number; style: SceneStyle; scene: PlannedScene; t: number };

/** Apparition d'un élément : fondu, montée légère ou révélation par le bas. Immobile ensuite. */
const enterStyle = (scene: PlannedScene, reveal: number, k: number): React.CSSProperties => {
  if (scene.enter === "revelation") return { clipPath: `inset(0 0 ${(1 - reveal) * 100}% 0)`, transform: `translateY(${(1 - reveal) * 18 * k}px)` };
  if (scene.enter === "montee") return { opacity: reveal, transform: `translateY(${(1 - reveal) * 28 * k}px)` };
  return { opacity: reveal };
};

/** Ornements d'angle : fins, discrets, tracés une seule fois à l'entrée, jamais sur le texte. */
const Ornament: React.FC<Ctx & { draw: number }> = ({ k, width, height, style, draw }) => {
  const { accent, secondary } = style.palette;
  const m = 56 * k;
  const sw = 2.5 * k;
  switch (style.ornament) {
    case "lignes":
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <line x1={m} y1={m} x2={m + 150 * k * draw} y2={m} stroke={accent} strokeWidth={sw} />
          <line x1={m} y1={m} x2={m} y2={m + 90 * k * draw} stroke={accent} strokeWidth={sw} />
          <line x1={width - m} y1={height - m} x2={width - m - 150 * k * draw} y2={height - m} stroke={secondary} strokeWidth={sw} />
        </svg>
      );
    case "arcs": {
      const r1 = 170 * k;
      const r2 = 120 * k;
      const c1 = (Math.PI / 2) * r1;
      const c2 = (Math.PI / 2) * r2;
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }} fill="none">
          <path d={`M ${m} ${m + r1} A ${r1} ${r1} 0 0 1 ${m + r1} ${m}`} stroke={accent} strokeWidth={sw} strokeDasharray={c1} strokeDashoffset={c1 * (1 - draw)} />
          <path d={`M ${m + 28 * k} ${m + r1} A ${r1 - 28 * k} ${r1 - 28 * k} 0 0 1 ${m + r1} ${m + 28 * k}`} stroke={secondary} strokeWidth={sw * 0.6} opacity={0.6} strokeDasharray={c1} strokeDashoffset={c1 * (1 - draw)} />
          <path d={`M ${width - m} ${height - m - r2} A ${r2} ${r2} 0 0 1 ${width - m - r2} ${height - m}`} stroke={accent} strokeWidth={sw} strokeDasharray={c2} strokeDashoffset={c2 * (1 - draw)} />
        </svg>
      );
    }
    case "blocs":
      return (
        <>
          <div style={{ position: "absolute", top: m, right: m, width: 96 * k * draw, height: 16 * k, background: accent }} />
          <div style={{ position: "absolute", top: m + 26 * k, right: m, width: 48 * k * draw, height: 16 * k, background: secondary }} />
          <div style={{ position: "absolute", bottom: m, left: m, width: 70 * k, height: 70 * k, border: `${sw}px solid ${secondary}`, opacity: draw }} />
        </>
      );
    case "cadre": {
      const L = 90 * k * draw;
      const corner = (x: number, y: number, dx: number, dy: number, key: string) => (
        <g key={key} stroke={accent} strokeWidth={sw}>
          <line x1={x} y1={y} x2={x + dx * L} y2={y} />
          <line x1={x} y1={y} x2={x} y2={y + dy * L} />
        </g>
      );
      return (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {corner(m, m, 1, 1, "a")}
          {corner(width - m, m, -1, 1, "b")}
          {corner(m, height - m, 1, -1, "c")}
          {corner(width - m, height - m, -1, -1, "d")}
        </svg>
      );
    }
    default:
      return null; // « frise » est dessinée par la mise en page des étapes ; « aucun » : rien
  }
};

/** Filet d'accent sous le titre : la seule touche de couleur vive de la composition. */
const Rule: React.FC<Ctx & { reveal: number }> = ({ style, k, reveal }) => (
  <div style={{ width: 84 * k * reveal, height: 5 * k, background: style.palette.accent, marginTop: 30 * k, marginLeft: style.align === "centre" ? "auto" : 0, marginRight: style.align === "centre" ? "auto" : 0 }} />
);

/** Taille voulue du titre selon sa longueur : un mot domine, une phrase reste lisible. */
const preferredTitleSize = (scene: PlannedScene, k: number) => {
  const n = scene.title.length;
  if (scene.layout === "motCle" || scene.style.preset === "typoDynamique") return (n <= 12 ? 170 : n <= 24 ? 120 : 90) * k;
  if (scene.layout === "chiffre") return (n <= 6 ? 230 : 150) * k;
  return (n <= 14 ? 104 : n <= 32 ? 84 : 68) * k;
};

/** Taille finale : réduite si le mot le plus long ne tient pas dans la largeur disponible (police mesurée). */
const titleSize = (scene: PlannedScene, k: number, availableWidth: number) =>
  fitTitleSize(scene.title, preferredTitleSize(scene, k), availableWidth, scene.style.titleFont, scene.style.uppercaseTitle);

type Zone = { left: number; top: number; width: number; height: number };

/**
 * Zone de composition : marges de sécurité du format (interface des réseaux sociaux), sans la bande
 * des sous-titres encore visibles. Toutes les grilles travaillent dans cette zone.
 */
const compositionZone = (scene: PlannedScene, width: number, height: number, k: number): Zone => {
  const safe = safeAreaFor(width, height);
  const band = scene.captionsBand;
  const top = Math.max(safe.top, 64 * k, band && band.top < 0.5 ? band.bottom * height + 40 * k : 0);
  const bottom = Math.max(safe.bottom, 64 * k, band && band.top >= 0.5 ? (1 - band.top) * height + 40 * k : 0);
  const left = Math.max(safe.left, 64 * k);
  const right = Math.max(safe.right, 64 * k);
  return { left, top, width: width - left - right, height: Math.max(120 * k, height - top - bottom) };
};

/** Géométrie de la grille radiale : cercle central et ellipse des informations, dans la zone. */
const radialGeometry = (zone: Zone, k: number) => {
  const labelW = Math.min(zone.width * 0.3, 320 * k);
  const core = Math.min(zone.height * 0.42, zone.width * 0.34, 320 * k);
  const rx = zone.width / 2 - labelW / 2;
  const ry = zone.height / 2 - 26 * k;
  // Assez de place si les étiquettes latérales et verticales restent hors du cercle central.
  const fits = rx >= core / 2 + labelW / 2 + 12 * k && ry >= core / 2 + 44 * k;
  return { core, labelW, rx, ry, fits };
};

/**
 * Énumération synchronisée sur la parole (scène « Énumération ») : chaque élément sort d'un masque au mot prononcé,
 * l'élément en cours reste au premier plan et les précédents reculent, un rail se remplit jusqu'à lui, un grand
 * numéro en contour donne la profondeur. Les autres listes gardent la mise en page « étapes » historique.
 */
const SpokenList: React.FC<Ctx & { zone: Zone; landscape: boolean; soft: string }> = ({ scene, style, k, t, zone, landscape, soft }) => {
  const items = scene.items;
  const reveal = (i: number) => itemReveal(t, i, scene);
  const env = sceneEnvelope(t, scene.duration, scene.enter, scene.exit, 0).reveal;
  const numCol = 96 * k;
  const avail = zone.width - numCol - 24 * k;
  const em = charWidthEm(style.titleFont, false);
  // Taille : le mot le plus long tient sur une ligne, chaque élément sur deux lignes au plus.
  let S = fitTitleSize(items.join(" "), (landscape ? 76 : 96) * k, avail, style.titleFont, false);
  S = Math.min(S, ...items.map((it) => (avail * 2 * 0.94) / Math.max(1, it.length * em)));
  const layout = (size: number) => {
    const lineH = size * 1.1;
    const rows = items.map((it) => Math.min(2, Math.max(1, Math.ceil((it.length * em * size) / (avail * 0.94)))) * lineH + size * 0.2);
    const gap = size * 0.34;
    const head = scene.subtitle ? 30 * k + gap * 1.5 : 0;
    return { lineH, rows, gap, total: head + rows.reduce((x, y) => x + y, 0) + gap * (items.length - 1) };
  };
  let L = layout(S);
  // La liste entière doit tenir en hauteur dans la zone (sinon réduction proportionnelle).
  if (L.total > zone.height * 0.94) {
    S *= (zone.height * 0.94) / L.total;
    L = layout(S);
  }
  const centers: number[] = [];
  L.rows.reduce((y, h) => (centers.push(y + h / 2), y + h + L.gap), 0);
  let active = -1;
  items.forEach((_, i) => {
    if (reveal(i) > 0) active = i;
  });
  // Rail jaune : du centre du premier élément jusqu'au centre de l'élément en cours, au rythme de son apparition.
  const fill = active <= 0 ? 0 : centers[active - 1] - centers[0] + (centers[active] - centers[active - 1]) * reveal(active);
  const ghost = Math.min(zone.width * 0.62, zone.height * 0.5, 620 * k);
  // Bloc centré (option des presets), sur l'état final (éléments lus réduits, dernier en entier), le plus longtemps visible : décalage seul, la largeur de mise en page et les retours à la ligne ne changent pas.
  const lines = items.map((it) => Math.min(2, Math.max(1, Math.ceil((it.length * em * S) / (avail * 0.94)))));
  const shift = scene.listAlign === "centre" ? Math.max(0, (zone.width - numCol - listContentWidth(items, lines, (x) => textWidth(x, style.titleFont, style.titleWeight, S, em), avail, items.map((_, i) => (i < items.length - 1 ? 1 - PAST_SHRINK : 1)))) / 2) : 0;
  const dot = 17 * k;
  return (
    <div style={{ position: "relative", opacity: env, transform: `${shift ? `translateX(${shift}px) ` : ""}translateY(${(1 - env) * -36 * k}px)` }}>
      {active >= 0 ? (
        <div key={active} style={{ position: "absolute", right: -24 * k, top: "50%", transform: `translateY(calc(-50% + ${(1 - reveal(active)) * 60 * k}px))`, fontFamily: fallbackStack(style.titleFont), fontWeight: 800, fontSize: ghost, lineHeight: 1, color: "transparent", WebkitTextStroke: `${2 * k}px ${style.palette.accent}`, opacity: 0.2 * reveal(active), pointerEvents: "none" }}>
          {String(active + 1).padStart(2, "0")}
        </div>
      ) : null}
      {scene.subtitle ? <div style={{ fontFamily: fallbackStack(style.bodyFont), fontWeight: 700, fontSize: 30 * k, lineHeight: `${30 * k}px`, letterSpacing: "0.14em", textTransform: "uppercase", color: style.palette.accent, marginBottom: L.gap * 1.5, marginLeft: numCol }}>{scene.subtitle}</div> : null}
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", left: 10 * k, top: centers[0], width: 3 * k, height: (centers[centers.length - 1] - centers[0]) * env, background: soft, opacity: 0.3 }} />
        <div style={{ position: "absolute", left: 10 * k, top: centers[0], width: 3 * k, height: fill, background: style.palette.accent }} />
        {items.map((it, i) => {
          const r = reveal(i);
          const past = i < items.length - 1 ? reveal(i + 1) : 0;
          return (
            <div key={i} style={{ position: "relative", height: L.rows[i], marginBottom: i < items.length - 1 ? L.gap : 0, display: "flex", alignItems: "center" }}>
              <div style={{ position: "absolute", left: 3 * k, top: L.rows[i] / 2 - dot / 2, width: dot, height: dot, borderRadius: "50%", background: i <= active ? style.palette.accent : style.palette.background, border: `${3 * k}px solid ${i <= active ? style.palette.accent : soft}`, transform: `scale(${0.6 + 0.4 * r})` }} />
              <div style={{ marginLeft: 44 * k, width: numCol - 44 * k, flex: "none", fontFamily: fallbackStack(style.bodyFont), fontWeight: 700, fontSize: Math.max(22 * k, S * 0.3), letterSpacing: "0.08em", color: style.palette.accent, opacity: r }}>{String(i + 1).padStart(2, "0")}</div>
              {/* Masque : le texte monte de sous sa ligne au moment où il est prononcé. */}
              <div style={{ overflow: "hidden", height: L.rows[i], display: "flex", alignItems: "center", flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: style.titleWeight, fontSize: S, lineHeight: `${L.lineH}px`, textWrap: "balance", color: style.palette.text, transform: `translateY(${(1 - r) * L.rows[i]}px) scale(${1 - PAST_SHRINK * past})`, transformOrigin: "0 50%", opacity: 1 - 0.45 * past }}>
                  {it}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const FullScene: React.FC<Ctx & { media: MediaBase }> = (c) => {
  const { scene, style, k, width, height, t, media } = c;
  const env = (i: number) => sceneEnvelope(t, scene.duration, scene.enter, scene.exit, i).reveal;
  // Éléments d'une liste : au moment où ils sont prononcés (énumération synchronisée) ou échelonnés.
  const itemEnv = (i: number) => itemReveal(t, i, scene);
  const zone = compositionZone(scene, width, height, k);
  // Deux colonnes possibles dès le carré ; empilées en vertical.
  const landscape = width >= height * 0.95;
  const centre = style.align === "centre";
  const lowContrast = scene.background.kind === "degrade" && scene.background.minContrast < 4.5;
  // Dégradé peu contrasté : ombre douce sous le texte (réservé aux grands titres, voir l'avertissement du plan).
  const textShadow = lowContrast ? `0 ${2 * k}px ${16 * k}px rgba(0,0,0,0.38)` : undefined;
  const soft = readableOn(style.palette.secondary, style.palette.background, style.palette.text);
  const items = scene.items;
  const font = (title: boolean, size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({
    fontFamily: fallbackStack(title ? style.titleFont : style.bodyFont),
    fontWeight: title ? style.titleWeight : style.bodyWeight,
    fontSize: size,
    color: style.palette.text,
    textShadow,
    ...extra,
  });
  const image = scene.layout === "carte" && scene.media ? scene.media : null;

  let body: React.ReactNode;
  // Pas la place pour la grille radiale (zone trop basse) : modules, plutôt que des textes qui se chevauchent.
  const grid = scene.grid === "radial" && !radialGeometry(zone, k).fits ? "modulaire" : scene.grid;
  switch (grid) {
    case "baseline": {
      // Rythme vertical : interlignes et espacements multiples d'une unité de ligne de base.
      const unit = Math.round(12 * k);
      const snap = (v: number) => Math.ceil(v / unit) * unit;
      if (scene.layout === "etapes" && scene.itemTimes?.length && scene.items.length) {
        body = <SpokenList {...c} zone={zone} landscape={landscape} soft={soft} />;
      } else if (scene.layout === "etapes") {
        // Hauteur de ligne proportionnelle à l'agrandissement facultatif des éléments (absent : inchangée).
        const lh = snap(64 * k * clampItemScale(scene.itemScale));
        const list = items.length ? items : [scene.title];
        // Une seule taille pour toute la liste (d'après l'élément le plus long) : les étapes restent alignées.
        const longest = list.reduce((a, b) => (b.length > a.length ? b : a), "");
        const itemSize = fitTitleSize(longest, listItemPreferredSize(longest, k, scene.itemScale), zone.width - snap(48 * k), style.titleFont, false, true);
        const head = scene.subtitle ? snap(48 * k) + unit * 2 : 0;
        body = (
          <div style={{ position: "relative", paddingLeft: snap(48 * k) }}>
            {scene.subtitle ? <div style={font(false, 34 * k, { color: soft, lineHeight: `${snap(48 * k)}px`, marginBottom: unit * 2, opacity: env(0) })}>{scene.subtitle}</div> : null}
            <div style={{ position: "absolute", left: 10 * k, top: head + lh / 2, width: 3 * k, height: Math.max(0, (list.length - 1) * (lh + unit * 2) * env(0)), background: style.palette.secondary }} />
            {list.map((it, i) => {
              const r = itemEnv(i);
              return (
                <div key={i} style={{ position: "relative", height: lh, marginBottom: unit * 2, opacity: r, transform: `translateX(${(1 - r) * 20 * k}px)`, display: "flex", alignItems: "center" }}>
                  <div style={{ position: "absolute", left: -snap(48 * k) + 0.5 * k, width: 22 * k, height: 22 * k, borderRadius: "50%", background: i === list.length - 1 ? style.palette.accent : style.palette.background, border: `${3 * k}px solid ${style.palette.accent}` }} />
                  <div style={font(true, itemSize, { lineHeight: `${lh}px`, whiteSpace: "nowrap" })}>{it}</div>
                </div>
              );
            })}
          </div>
        );
      } else {
        const size = (scene.title.length <= 40 ? 80 : 64) * k;
        body = (
          <div>
            <div style={{ width: 56 * k * env(0), height: 4 * k, background: style.palette.accent, marginBottom: unit * 3 }} />
            <div style={{ ...font(true, size, { lineHeight: `${snap(size * 1.18)}px`, textWrap: "balance" }), ...enterStyle(scene, env(0), k) }}>{scene.title}</div>
            {scene.subtitle ? <div style={font(false, 36 * k, { color: soft, lineHeight: `${snap(36 * k * 1.4)}px`, marginTop: unit * 3, opacity: env(1) })}>{scene.subtitle}</div> : null}
          </div>
        );
      }
      break;
    }
    case "axial": {
      // Axe horizontal tracé depuis le centre : le titre s'appuie dessus, le texte secondaire en dessous.
      body = (
        <div style={{ position: "relative", height: zone.height }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 3 * k, background: style.palette.accent, transform: `scaleX(${env(0)})` }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: `calc(50% + ${28 * k}px)`, textAlign: "center", ...enterStyle(scene, env(0), k) }}>
            <span style={font(true, titleSize(scene, k, zone.width), { lineHeight: 1.02, textTransform: style.uppercaseTitle ? "uppercase" : "none" })}>{keepNumbersTogether(scene.title)}</span>
          </div>
          {scene.subtitle ? <div style={{ position: "absolute", left: 0, right: 0, top: `calc(50% + ${30 * k}px)`, textAlign: "center", ...font(false, 36 * k, { color: soft, opacity: env(1) }) }}>{scene.subtitle}</div> : null}
        </div>
      );
      break;
    }
    case "modulaire": {
      const list = items.length ? items : [scene.title];
      const cols = landscape ? Math.min(3, list.length) : list.length <= 2 ? 1 : 2;
      body = (
        <div>
          {scene.title && items.length ? <div style={{ ...font(true, 64 * k, { lineHeight: 1.1, marginBottom: 40 * k }), ...enterStyle(scene, env(0), k) }}>{scene.title}</div> : null}
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 28 * k }}>
            {list.map((it, i) => {
              const r = itemEnv(i);
              return (
                <div key={i} style={{ borderTop: `${6 * k}px solid ${i === list.length - 1 ? style.palette.accent : style.palette.secondary}`, background: `${style.palette.text}0F`, padding: `${24 * k}px ${26 * k}px`, opacity: r, transform: `translateY(${(1 - r) * 18 * k}px)` }}>
                  <div style={font(false, 30 * k, { color: style.palette.accent, fontWeight: 700, marginBottom: 10 * k })}>{String(i + 1).padStart(2, "0")}</div>
                  <div style={font(true, (it.length <= 14 ? 50 : 40) * k, { lineHeight: 1.15 })}>{it}</div>
                </div>
              );
            })}
          </div>
          {scene.subtitle ? <div style={font(false, 32 * k, { color: soft, marginTop: 32 * k, opacity: env(list.length + 1) })}>{scene.subtitle}</div> : null}
        </div>
      );
      break;
    }
    case "radial": {
      // Concept central, informations réparties autour (au plus 6), reliées par des traits fins.
      // Ellipse adaptée à la zone : en 16:9 ou en carré (zone large et basse), les informations
      // s'écartent sur les côtés au lieu de recouvrir le cercle central.
      const list = items.slice(0, 6);
      const { core, labelW, rx, ry } = radialGeometry(zone, k);
      const cx = zone.width / 2;
      const cy = zone.height / 2;
      body = (
        <div style={{ position: "relative", width: zone.width, height: zone.height }}>
          <svg width={zone.width} height={zone.height} style={{ position: "absolute", inset: 0 }}>
            {list.map((_, i) => {
              const a = -Math.PI / 2 + (2 * Math.PI * i) / list.length;
              const r = itemEnv(i);
              const from = { x: cx + Math.cos(a) * (core / 2), y: cy + Math.sin(a) * (core / 2) };
              const to = { x: cx + Math.cos(a) * rx * 0.72, y: cy + Math.sin(a) * ry * 0.72 };
              return <line key={i} x1={from.x} y1={from.y} x2={from.x + (to.x - from.x) * r} y2={from.y + (to.y - from.y) * r} stroke={style.palette.secondary} strokeWidth={2 * k} />;
            })}
          </svg>
          <div style={{ position: "absolute", left: cx - core / 2, top: cy - core / 2, width: core, height: core, borderRadius: "50%", border: `${3 * k}px solid ${style.palette.accent}`, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 16 * k, opacity: env(0) }}>
            {/* Taille bornée par le diamètre : un mot en capitales larges (Cinzel) ne déborde pas du cercle. */}
            <span style={font(true, Math.min(52 * k, (core * 0.88) / (Math.max(4, scene.title.length) * (style.uppercaseTitle || style.titleFont === "Cinzel" ? 0.66 : 0.56))), { lineHeight: 1.08 })}>{scene.title}</span>
          </div>
          {list.map((it, i) => {
            const a = -Math.PI / 2 + (2 * Math.PI * i) / list.length;
            const w = labelW;
            return (
              <div key={i} style={{ position: "absolute", left: cx + Math.cos(a) * rx - w / 2, top: cy + Math.sin(a) * ry - 22 * k, width: w, textAlign: "center", opacity: itemEnv(i), ...font(false, (it.length <= 12 ? 36 : 28) * k, { fontWeight: 600, lineHeight: 1.15 }) }}>
                {it}
              </div>
            );
          })}
        </div>
      );
      break;
    }
    case "colonnes": {
      // Largeur de chaque colonne (grille 1fr / 1,15fr en paysage, une seule colonne sinon).
      const gap = landscape ? width * 0.05 : 0;
      const colWidth = (i: 0 | 1) => (landscape ? ((zone.width - gap) * (i === 0 ? 1 : 1.15)) / 2.15 : zone.width);
      const first = image ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", opacity: env(0) }}>
          <Img src={mediaUrl(media, image)} style={{ maxWidth: "100%", maxHeight: zone.height * 0.8, objectFit: "contain" }} />
        </div>
      ) : (
        <div style={{ ...font(true, titleSize(scene, k, colWidth(0)), { lineHeight: 1.05 }), ...enterStyle(scene, env(0), k) }}>{keepNumbersTogether(scene.title)}</div>
      );
      const second = image ? (
        <div>
          <div style={{ ...font(true, titleSize(scene, k, colWidth(1)) * 0.85, { lineHeight: 1.08 }), ...enterStyle(scene, env(1), k) }}>{keepNumbersTogether(scene.title)}</div>
          <div style={{ width: 84 * k * env(1), height: 5 * k, background: style.palette.accent, marginTop: 28 * k }} />
          {scene.subtitle ? <div style={font(false, 34 * k, { color: soft, marginTop: 24 * k, opacity: env(2) })}>{scene.subtitle}</div> : null}
        </div>
      ) : (
        <div style={{ borderLeft: `${3 * k}px solid ${style.palette.accent}`, paddingLeft: 32 * k }}>
          {(items.length ? items : [scene.subtitle]).filter(Boolean).map((it, i) => (
            <div key={i} style={font(false, 36 * k, { color: soft, marginBottom: 18 * k, opacity: itemEnv(i) })}>{it}</div>
          ))}
        </div>
      );
      body = (
        <div style={{ display: "grid", gridTemplateColumns: landscape ? "1fr 1.15fr" : "1fr", gap: landscape ? width * 0.05 : 48 * k, alignItems: "center" }}>
          {first}
          {second}
        </div>
      );
      break;
    }
    default: {
      // Hiérarchique : un élément principal, un repère d'accent, un texte secondaire.
      const isNumber = scene.layout === "chiffre";
      const heading = scene.layout === "etapes" && !scene.title ? items.join(" · ") : scene.title;
      body = (
        <div>
          {image ? (
            <div style={{ display: "flex", justifyContent: centre ? "center" : "flex-start", marginBottom: 56 * k, opacity: env(0) }}>
              <Img src={mediaUrl(media, image)} style={{ maxWidth: zone.width, maxHeight: zone.height * 0.4, objectFit: "contain" }} />
            </div>
          ) : null}
          <div style={{ ...font(true, titleSize({ ...scene, title: heading }, k, zone.width), { lineHeight: 1.08, letterSpacing: style.uppercaseTitle ? "0.01em" : "-0.01em", textTransform: style.uppercaseTitle ? "uppercase" : "none", textAlign: centre ? "center" : "left", textWrap: "balance", color: isNumber ? style.palette.accent : style.palette.text }), ...enterStyle(scene, env(image ? 1 : 0), k) }}>
            {keepNumbersTogether(heading)}
          </div>
          {style.ornament !== "aucun" && !isNumber ? <Rule {...c} reveal={env(1)} /> : null}
          {scene.subtitle ? <div style={font(false, 38 * k * (scene.subtitleScale ? Math.min(2, Math.max(1, scene.subtitleScale)) : 1), { color: soft, lineHeight: 1.3, marginTop: 26 * k, textAlign: centre ? "center" : "left", opacity: env(2), transform: `translateY(${(1 - env(2)) * 14 * k}px)` })}>{scene.subtitle}</div> : null}
        </div>
      );
    }
  }
  return (
    <AbsoluteFill style={{ background: scene.background.kind === "degrade" ? scene.background.css : style.palette.background }}>
      <Ornament {...c} draw={env(0)} />
      <div style={{ position: "absolute", left: zone.left, top: zone.top, width: zone.width, height: zone.height, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ width: "100%" }}>{body}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Bandeau de nom : le visage reste visible ; placé du côté opposé aux sous-titres. */
const NameBand: React.FC<Ctx & { captionsY: number }> = (c) => {
  const { scene, style, k, width, height, t, captionsY } = c;
  const reveal = sceneEnvelope(t, scene.duration, scene.enter, scene.exit, 0).reveal;
  const top = captionsY > 0.5 ? height * 0.1 : height * 0.74;
  return (
    <div style={{ position: "absolute", left: width * 0.07, top, display: "flex", alignItems: "stretch", maxWidth: width * 0.86, clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}>
      <div style={{ width: 8 * k, background: style.palette.accent }} />
      <div style={{ background: style.palette.background, padding: `${18 * k}px ${30 * k}px` }}>
        <div style={{ fontFamily: fallbackStack(style.titleFont), fontWeight: style.titleWeight, fontSize: 58 * k, color: style.palette.text, lineHeight: 1.1 }}>{scene.title}</div>
        {scene.subtitle ? <div style={{ fontFamily: fallbackStack(style.bodyFont), fontSize: 30 * k, color: readableOn(style.palette.secondary, style.palette.background, style.palette.text), marginTop: 6 * k }}>{scene.subtitle}</div> : null}
      </div>
    </div>
  );
};

const SceneView: React.FC<{ scene: PlannedScene; media: MediaBase; captionsY: number }> = ({ scene, media, captionsY }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const k = Math.min(width, height) / 1080;
  const { opacity } = sceneEnvelope(t, scene.duration, scene.enter, scene.exit);
  const c: Ctx = { k, width, height, style: scene.style, scene, t };
  // Scènes signature (mur de cartes 3D, page de profil, manifeste, chrono) : composition dédiée.
  const Signature = SIGNATURE_LAYOUTS[scene.layout as keyof typeof SIGNATURE_LAYOUTS];
  if (Signature) return <AbsoluteFill style={{ opacity, pointerEvents: "none" }}><Signature scene={scene} style={scene.style} t={t} width={width} height={height} k={k} mediaSrc={scene.media ? mediaUrl(media, scene.media) : null} /></AbsoluteFill>;
  return <AbsoluteFill style={{ opacity, pointerEvents: "none" }}>{scene.fullScreen ? <FullScene {...c} media={media} /> : <NameBand {...c} captionsY={captionsY} />}</AbsoluteFill>;
};

/**
 * Scènes graphiques : calque opaque au-dessus de la vidéo, qui continue dessous (la voix n'est
 * jamais interrompue). Placement et durées viennent du plan : identiques à l'aperçu et à l'export.
 */
export const ScenesLayer: React.FC<{ scenes: PlannedScene[]; media: MediaBase; captionsY: number }> = ({ scenes, media, captionsY }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {scenes.map((s) => (
        <Sequence key={s.id} from={Math.round(s.start * fps)} durationInFrames={Math.max(1, Math.round(s.duration * fps))} layout="none">
          <SceneView scene={s} media={media} captionsY={captionsY} />
        </Sequence>
      ))}
    </>
  );
};
