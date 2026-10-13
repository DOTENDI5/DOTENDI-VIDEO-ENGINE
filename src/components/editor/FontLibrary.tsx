"use client";
import React, { useEffect, useMemo, useState } from "react";
import { type FontFamilyEntry, type FontUse, buildFontLibrary, nearestWeight } from "../../editor/font-library";
import type { ProjectSettings } from "../../editor/types";
import type { AssetEntry } from "../../library/types";
import { assetUrl } from "../library/libraryApi";
import { Badge, Button, ColorInput, Row, Section, Select, Slider, TextInput } from "./ui";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;
type LoadState = "chargement" | "ok" | "erreur" | "systeme";

/** Fichiers déjà chargés dans la page (une seule fois, même si l'onglet est rouvert). */
const registered = new Map<string, Promise<FontFace>>();

/**
 * Charge dans la page le fichier d'aperçu de chaque famille des assets (FontFace), depuis la même
 * adresse que la bibliothèque : l'aperçu montre le vrai fichier, celui qu'utilise le rendu.
 */
const useFontPreviews = (fonts: FontFamilyEntry[], catalog: AssetEntry[]) => {
  const [state, setState] = useState<Record<string, LoadState>>({});
  useEffect(() => {
    let alive = true;
    for (const f of fonts) {
      if (f.source === "systeme" || !f.previewFile) {
        setState((s) => ({ ...s, [f.family]: "systeme" }));
        continue;
      }
      const entry = catalog.find((a) => a.id === f.previewFile!.id);
      if (!entry) continue;
      const key = entry.id;
      if (!registered.has(key)) {
        const face = new FontFace(f.family, `url("${assetUrl(entry)}")`, { weight: String(f.previewFile.weight), style: f.previewFile.italic ? "italic" : "normal" });
        registered.set(key, face.load().then((loaded) => (document.fonts.add(loaded), loaded)));
      }
      setState((s) => ({ ...s, [f.family]: s[f.family] === "ok" ? "ok" : "chargement" }));
      registered
        .get(key)!
        .then(() => alive && setState((s) => ({ ...s, [f.family]: "ok" })))
        .catch(() => {
          registered.delete(key); // nouvel essai possible plus tard
          if (alive) setState((s) => ({ ...s, [f.family]: "erreur" }));
        });
    }
    return () => {
      alive = false;
    };
  }, [fonts, catalog]);
  return state;
};

const USE_LABEL: Record<FontUse, string> = { "sous-titres": "Sous-titres", titres: "Titres" };

/**
 * Bibliothèque typographique des vidéos : polices réellement présentes (aperçu réel, graisses,
 * licence, usages conseillés) et réglages des sous-titres modifiés en direct (taille, interligne,
 * espacement, couleur) : l'aperçu vidéo et l'export utilisent exactement ces valeurs.
 */
export const FontLibrary: React.FC<{ s: ProjectSettings; set: Upd; catalog: AssetEntry[] | null }> = ({ s, set, catalog }) => {
  const [sample, setSample] = useState("Montre comment tu travailles");
  const [filter, setFilter] = useState<"toutes" | FontUse>("toutes");
  const fonts = useMemo(
    () =>
      buildFontLibrary(
        (catalog ?? [])
          .filter((a) => a.type === "font")
          .map((a) => ({
            id: a.id,
            path: a.path,
            origin: a.origin,
            ok: a.validation.errors.length === 0,
            family: a.font?.family ?? null,
            weight: a.font?.weight ?? null,
            italic: !!a.font?.italic,
            license: { status: a.license.status, name: a.license.name },
            missingFrenchChars: a.font?.missingFrenchChars ?? [],
          })),
      ),
    [catalog],
  );
  const load = useFontPreviews(fonts, catalog ?? []);
  const c = s.captions;
  const g = s.graphics;
  const setC = (patch: Partial<typeof c>) => set((cur) => ({ ...cur, captions: { ...cur.captions, ...patch, typoPreset: "personnalise" } }));
  const setG = (patch: Partial<typeof g>) => set((cur) => ({ ...cur, graphics: { ...cur.graphics, ...patch } }));
  if (!catalog) return <p className="text-sm text-ink-muted">Chargement de la bibliothèque…</p>;
  const shown = fonts.filter((f) => filter === "toutes" || f.uses.includes(filter));
  // Aperçu à l'échelle de l'interface : taille des sous-titres pour 1080 px, réduite de moitié.
  const previewPx = Math.round(c.fontSizePx * 0.5);

  return (
    <>
      <Section title="Sous-titres : réglages en direct" hint="Ces valeurs sont celles des sous-titres du projet : l'aperçu vidéo et l'export les utilisent telles quelles.">
        <Row label="Texte d'essai">
          <TextInput value={sample} onChange={setSample} />
        </Row>
        <Row label="Taille" hint="Pour 1080 px de large ; 44 px minimum pour un téléphone">
          <Slider value={c.fontSizePx} min={36} max={130} step={1} digits={0} unit=" px" onChange={(v) => setC({ fontSizePx: v })} />
        </Row>
        <Row label="Interligne">
          <Slider value={c.lineHeight} min={0.9} max={1.8} step={0.05} onChange={(v) => setC({ lineHeight: v })} />
        </Row>
        <Row label="Espacement des lettres">
          <Slider value={c.letterSpacingEm} min={-0.05} max={0.2} step={0.01} unit=" em" onChange={(v) => setC({ letterSpacingEm: v })} />
        </Row>
        <Row label="Couleur du texte">
          <ColorInput value={c.textColor} onChange={(v) => setC({ textColor: v, paletteId: "" })} />
        </Row>
        <p className="text-xs text-ink-muted">
          Sous-titres : <b className="text-ink">{c.fontFamily}</b> {c.fontWeight}
          {c.emphasisFontFamily ? <> · mots-clés : <b className="text-ink">{c.emphasisFontFamily}</b></> : null} · scènes : titres <b className="text-ink">{g.titleFont ?? "police du style"}</b>, texte <b className="text-ink">{g.bodyFont ?? "police du style"}</b>
        </p>
        {g.titleFont || g.bodyFont ? (
          <Button variant="ghost" className="w-fit" onClick={() => setG({ titleFont: null, bodyFont: null })}>
            Scènes : revenir aux polices de chaque style
          </Button>
        ) : null}
      </Section>

      <Section title={`Polices disponibles (${shown.length})`} hint="Seules les polices dont le fichier existe sur ce PC. Les polices des assets sont embarquées dans le rendu ; celles de Windows n'existent que sur ce PC.">
        <Row label="Afficher">
          <Select value={filter} options={[{ id: "toutes", label: "Toutes" }, { id: "sous-titres", label: "Conseillées pour les sous-titres" }, { id: "titres", label: "Conseillées pour les titres" }]} onChange={setFilter} />
        </Row>
        <ul className="grid gap-3">
          {shown.map((f) => {
            const st = load[f.family];
            const usedBy = [c.fontFamily === f.family ? "sous-titres" : null, c.emphasisFontFamily === f.family ? "mots-clés" : null, g.titleFont === f.family ? "titres des scènes" : null, g.bodyFont === f.family ? "texte des scènes" : null].filter(Boolean);
            return (
              <li key={f.family} className={`rounded-lg border p-3 ${usedBy.length ? "border-brand/60" : "border-line"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-ink">{f.family}</span>
                  <span className="flex flex-wrap gap-1">
                    {f.uses.map((u) => (
                      <Badge key={u} tone="info">
                        {USE_LABEL[u]}
                      </Badge>
                    ))}
                    {usedBy.length ? <Badge tone="ok">Utilisée : {usedBy.join(", ")}</Badge> : null}
                  </span>
                </div>
                <div
                  className="mt-2 overflow-hidden rounded-md bg-night-sunken px-3 py-2"
                  style={{
                    fontFamily: `"${f.family}", "Segoe UI", sans-serif`,
                    fontWeight: nearestWeight(f.weights, c.fontWeight),
                    fontSize: previewPx,
                    lineHeight: c.lineHeight,
                    letterSpacing: `${c.letterSpacingEm}em`,
                    color: c.textColor,
                    textTransform: c.uppercase ? "uppercase" : "none",
                  }}
                >
                  {st === "erreur" ? <span className="text-sm text-red-300">Fichier illisible : aperçu impossible.</span> : st === "chargement" ? <span className="text-sm text-ink-muted">Chargement de la police…</span> : sample || f.family}
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  {f.style} · graisses {f.weights.join(", ")}
                  {f.italic ? " · italique" : ""} · conseillé : {f.recommended.sizePx} px, interligne {f.recommended.lineHeight} · {f.license}
                </p>
                {f.warnings.map((w) => (
                  <p key={w} className="text-[11px] text-amber-200">
                    ⚠ {w}
                  </p>
                ))}
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button onClick={() => setC({ fontFamily: f.family, fontWeight: nearestWeight(f.weights, c.fontWeight) })} disabled={c.fontFamily === f.family}>
                    Sous-titres
                  </Button>
                  <Button onClick={() => setC({ emphasisFontFamily: f.family })} disabled={c.emphasisFontFamily === f.family}>
                    Mots-clés
                  </Button>
                  <Button onClick={() => setG({ titleFont: f.family })} disabled={g.titleFont === f.family}>
                    Titres des scènes
                  </Button>
                  <Button onClick={() => setG({ bodyFont: f.family })} disabled={g.bodyFont === f.family}>
                    Texte des scènes
                  </Button>
                  {c.fontFamily === f.family ? (
                    <Button variant="ghost" onClick={() => setC({ fontSizePx: f.recommended.sizePx, lineHeight: f.recommended.lineHeight, letterSpacingEm: f.recommended.letterSpacingEm })}>
                      Réglages conseillés
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
};
