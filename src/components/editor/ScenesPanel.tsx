"use client";
import React, { useMemo } from "react";
import { type MediaCandidate, type SceneProposal, type SceneVisual, proposeScenes, shortPhrase } from "../../editor/scene-proposals";
import { SCENE_PALETTES, SCENE_PRESETS, SCENE_PRESET_IDS, paletteProblems, sceneStyle } from "../../editor/scenes";
import { sanitizeWords } from "../../editor/transcript";
import type { EditPlan, GraphicScene, ProjectSettings, ScenePalette, ScenePresetId, SceneLayout } from "../../editor/types";
import type { AssetEntry } from "../../library/types";
import { type ProjectState, fmtTime } from "./api";
import { Badge, Button, ColorInput, Row, Section, Select, TextInput, Toggle } from "./ui";
import { GRADIENTS, GRIDS, GRID_IDS, type GridId } from "../../editor/design-system";
import { GradientPicker, PaletteChips } from "./DesignSwatches";
import { BrollLibrary } from "./BrollLibrary";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;

const VISUAL_LABEL: Record<SceneVisual, { label: string; tone: "ok" | "warn" | "info" }> = {
  visage: { label: "Visage gardé", tone: "info" },
  graphique: { label: "Scène graphique", tone: "ok" },
  pause: { label: "Pause éditoriale", tone: "warn" },
};
const LAYOUTS: { id: SceneLayout; label: string }[] = [
  { id: "carte", label: "Carte (titre, image si disponible)" },
  { id: "titre", label: "Titre et texte secondaire" },
  { id: "motCle", label: "Mot-clé dominant" },
  { id: "phrase", label: "Phrase courte (pause éditoriale)" },
  { id: "chiffre", label: "Chiffre" },
  { id: "etapes", label: "Étapes / dates" },
  { id: "nom", label: "Bandeau de nom (visage visible)" },
  { id: "murCartes", label: "Mur de cartes 3D (énumération, signature)" },
  { id: "pageProfil", label: "Page de profil (éléments cités)" },
  { id: "manifeste", label: "Manifeste : négation → affirmation" },
  { id: "chrono", label: "Chrono (nombre + anneau)" },
  { id: "filConducteur", label: "Objet conducteur (prompt 8 : un objet devient chaque élément)" },
  { id: "depart", label: "Départ : attributs accrochés à une personne qui s'en va (prompt 20)" },
  { id: "logoFin", label: "Carte de fin : l'objet devient le logo (prompts 8 et 20)" },
  { id: "commentaire", label: "CTA en fenêtre de chat : la question s'écrit, barre de réponse + bouton d'envoi" },
];
const PRESET_OPTIONS = SCENE_PRESET_IDS.map((id) => ({ id, label: SCENE_PRESETS[id].label }));
const COLOR_FIELDS: { key: keyof ScenePalette; label: string }[] = [
  { key: "background", label: "Fond" },
  { key: "text", label: "Texte" },
  { key: "accent", label: "Accent" },
  { key: "secondary", label: "Secondaire" },
];

/** Scènes graphiques : propositions à valider, scènes retenues modifiables, style du projet. */
export const ScenesPanel: React.FC<{ s: ProjectSettings; set: Upd; state: ProjectState; plan: EditPlan | null; catalog: AssetEntry[] | null; onSeek: (editSec: number) => void; preview: GraphicScene | null; onPreview: (scene: GraphicScene | null, editSec?: number) => void; currentSrc: number | null }> = ({ s, set, state, plan, catalog, onSeek, preview, onPreview, currentSrc }) => {
  const g = s.graphics;
  const setG = (patch: Partial<typeof g> | ((cur: typeof g) => Partial<typeof g>)) => set((cur) => ({ ...cur, graphics: { ...cur.graphics, ...(typeof patch === "function" ? patch(cur.graphics) : patch) } }));
  const setScene = (id: string, patch: Partial<GraphicScene>) => setG((cur) => ({ scenes: cur.scenes.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));

  const words = useMemo(() => (state.transcript ? sanitizeWords(state.transcript.words) : []), [state.transcript]);
  // Images et logos RÉELLEMENT présents : bibliothèque + fichiers importés dans le projet.
  const media = useMemo((): MediaCandidate[] => {
    const lib = (catalog ?? []).filter((a) => a.type === "image" && a.validation.errors.length === 0).map((a) => ({ media: { kind: "builtin" as const, path: a.path }, name: a.path.split("/").pop() ?? a.name }));
    const own = state.assets.filter((a) => a.kind === "logo" || (a.kind === "broll" && /\.(png|jpe?g|webp|svg)$/i.test(a.name))).map((a) => ({ media: { kind: "project" as const, path: a.path }, name: a.name }));
    return [...own, ...lib];
  }, [catalog, state.assets]);
  const proposals = useMemo(() => (plan && words.length ? proposeScenes(words, plan.timeline, media) : []), [plan, words, media]);
  const taken = new Set([...g.scenes.map((x) => x.proposalId), ...g.rejected]);
  const open = proposals.filter((p) => !taken.has(p.id));

  const sentenceOf = (sc: GraphicScene) => {
    const a = words.findIndex((w) => w.id === sc.fromWordId);
    const b = words.findIndex((w) => w.id === sc.toWordId);
    return a >= 0 && b >= a ? words.slice(a, b + 1).map((w) => w.text).join(" ") : "";
  };
  const accept = (p: SceneProposal, keepFace = false) => {
    const scene = p.scene;
    if (!scene) return;
    onPreview(null);
    setG((cur) => ({ enabled: true, scenes: [...cur.scenes.filter((x) => x.id !== scene.id), { ...scene, keepFace }] }));
  };
  const reject = (p: SceneProposal) => {
    onPreview(null);
    setG((cur) => ({ rejected: [...cur.rejected, p.id] }));
  };
  const projectPalette = g.palette ?? SCENE_PRESETS[g.preset].palette;
  const problems = paletteProblems(projectPalette);

  return (
    <>
      <Section title="Scènes graphiques" hint="Pendant une scène, l'image de la personne est remplacée par une composition plein écran ; la voix continue sans coupure. Les propositions viennent de règles simples appliquées à la transcription (expressions, noms propres, chiffres, ponctuation), pas d'une compréhension du sens : rien n'est ajouté sans votre accord.">
        <Toggle label="Afficher les scènes graphiques dans le montage" checked={g.enabled} onChange={(enabled) => setG({ enabled })} />
        <Row label="Style du projet" hint={SCENE_PRESETS[g.preset].description}>
          <Select value={g.preset} options={PRESET_OPTIONS} onChange={(preset: ScenePresetId) => setG({ preset })} />
        </Row>
        <Row label="Palette" hint="Appliquée à toutes les scènes ; chaque couleur reste modifiable.">
          <Select
            value={g.palette ? (SCENE_PALETTES.find((p) => JSON.stringify(p.palette) === JSON.stringify(g.palette))?.id ?? "perso") : "style"}
            options={[{ id: "style", label: "Palette du style" }, ...SCENE_PALETTES.map((p) => ({ id: p.id, label: p.label })), { id: "perso", label: "Personnalisée", disabled: true }]}
            onChange={(id) => setG({ palette: id === "style" ? null : (SCENE_PALETTES.find((p) => p.id === id)?.palette ?? g.palette) })}
          />
        </Row>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_FIELDS.map((f) => (
            <Row key={f.key} label={f.label}>
              <ColorInput value={projectPalette[f.key]} onChange={(v) => setG({ palette: { ...projectPalette, [f.key]: v } })} />
            </Row>
          ))}
        </div>
        <PaletteChips palette={projectPalette} />
        {problems.length ? problems.map((p) => <p key={p} className="text-xs text-amber-200">⚠ Palette : {p}.</p>) : <Badge tone="ok">Contraste vérifié (texte ≥ 4,5:1, accent ≥ 3:1)</Badge>}
        <Row label="Dégradé" hint="Appliqué seulement aux titres, chiffres et mots-clés : les phrases, cartes et étapes restent sobres (fond uni). Chaque scène peut changer ce choix.">
          <GradientPicker value={g.gradient} onChange={(gradient) => setG({ gradient })} />
        </Row>
        <Button variant="ghost" className="w-fit" onClick={() => setG({ preset: "editorialBlanc", palette: null, gradient: null })}>
          Réinitialiser le style du projet
        </Button>
        <Toggle label="Pas de doublon avec les sous-titres" hint="Sous-titres masqués pendant une scène qui affiche déjà ce qui est dit" checked={g.dedupeCaptions} onChange={(dedupeCaptions) => setG({ dedupeCaptions })} />
      </Section>

      <BrollLibrary
        words={words}
        currentSrc={currentSrc}
        plan={plan}
        preview={preview}
        onPreview={onPreview}
        inserted={new Set(g.scenes.map((x) => x.id))}
        onInsert={(scene) => setG((cur) => ({ enabled: true, scenes: [...cur.scenes.filter((x) => x.id !== scene.id), scene] }))}
      />

      <Section title={`Propositions (${open.length})`} hint="Chaque proposition indique la phrase, son intervalle et la règle qui l'a déclenchée. « Garder le visage » enregistre le choix sans afficher de scène.">
        {!state.transcript ? <p className="text-xs text-zinc-400">Transcrivez d&apos;abord la vidéo (onglet Transcription) : les propositions sont calculées à partir des mots et de leurs horodatages.</p> : null}
        {state.transcript && !open.length ? <p className="text-xs text-zinc-400">Aucune proposition en attente.</p> : null}
        {open.some((p) => p.scene) ? (
          <Button variant="primary" className="w-fit" onClick={() => setG((cur) => ({ enabled: true, scenes: [...cur.scenes, ...open.filter((p) => p.scene && !cur.scenes.some((x) => x.id === p.scene!.id)).map((p) => p.scene!)] }))}>
            Accepter toutes les propositions
          </Button>
        ) : null}
        <ul className="space-y-2">
          {open.map((p) => (
            <li key={p.id} className="rounded-lg border border-white/10 p-3 text-xs text-zinc-300">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={VISUAL_LABEL[p.visual].tone}>{VISUAL_LABEL[p.visual].label}</Badge>
                <span className="text-zinc-500">
                  montage {fmtTime(p.edit.start)}–{fmtTime(p.edit.end)} · source {p.src.start.toFixed(2)}–{p.src.end.toFixed(2)} s · confiance {Math.round(p.confidence * 100)} %
                </span>
              </div>
              <p className="mt-1 text-white">« {p.sentence} »</p>
              {p.scene ? <p className="mt-1">Proposé : <b className="text-brand">{p.scene.title || p.scene.items.join(" · ")}</b> ({LAYOUTS.find((l) => l.id === p.scene!.layout)?.label})</p> : null}
              <p className="mt-1 text-zinc-500">{p.reason}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => onSeek(p.edit.start)}>Voir</Button>
                {p.scene ? (
                  <>
                    {/* Aperçu réel avant d'accepter : la scène est ajoutée au plan de l'aperçu seulement, rien n'est enregistré. */}
                    <Button variant={preview?.id === p.scene.id ? "primary" : "secondary"} onClick={() => (preview?.id === p.scene!.id ? onPreview(null) : onPreview(p.scene, p.edit.start))}>
                      {preview?.id === p.scene.id ? "Fin de l'aperçu" : "Prévisualiser"}
                    </Button>
                    <Button variant="primary" onClick={() => accept(p)}>Accepter</Button>
                    {p.scene.layout !== "nom" ? <Button variant="secondary" onClick={() => accept(p, true)}>Garder le visage</Button> : null}
                    <Button variant="danger" onClick={() => reject(p)}>Rejeter</Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => reject(p)}>Compris</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {g.rejected.length ? (
          <Button variant="ghost" className="w-fit" onClick={() => setG({ rejected: [] })}>
            Réafficher les {g.rejected.length} proposition(s) refusée(s)
          </Button>
        ) : null}
      </Section>

      <Section title={`Scènes du montage (${g.scenes.length})`} hint="Vos choix sont enregistrés dans le projet : un nouveau calcul des propositions ne les efface jamais.">
        {!g.scenes.length ? <p className="text-xs text-zinc-400">Aucune scène retenue.</p> : null}
        <ul className="space-y-3">
          {[...g.scenes]
            .sort((a, b) => (words.findIndex((w) => w.id === a.fromWordId) ?? 0) - (words.findIndex((w) => w.id === b.fromWordId) ?? 0))
            .map((sc) => {
              const placed = plan?.scenes.find((x) => x.id === sc.id);
              const style = sceneStyle(g, sc);
              const sentence = sentenceOf(sc);
              return (
                <li key={sc.id} className="space-y-2 rounded-lg border border-white/10 p-3 text-xs text-zinc-300">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-white">{sc.title || sc.items.join(" · ") || "(sans titre)"}</span>
                    {sc.keepFace ? <Badge tone="info">Visage gardé (non affichée)</Badge> : placed ? <Badge tone="ok">{fmtTime(placed.start)}–{fmtTime(placed.start + placed.duration)}</Badge> : <Badge tone="err">Non placée (voir avertissements)</Badge>}
                  </div>
                  {sentence ? <p className="text-zinc-500">« {sentence} »</p> : <p className="text-red-300">Mots introuvables dans la transcription actuelle.</p>}
                  <Row label="Mise en page">
                    <Select value={sc.layout} options={LAYOUTS} onChange={(layout) => setScene(sc.id, { layout })} />
                  </Row>
                  <Row label="Style">
                    <Select value={sc.preset ?? "projet"} options={[{ id: "projet", label: `Style du projet (${SCENE_PRESETS[g.preset].label})` }, ...PRESET_OPTIONS]} onChange={(v) => setScene(sc.id, { preset: v === "projet" ? null : (v as ScenePresetId) })} />
                  </Row>
                  {sc.layout === "etapes" ? (
                    <Row label="Étapes / dates" hint="Séparées par « ; »">
                      <TextInput value={sc.items.join(" ; ")} onChange={(v) => setScene(sc.id, { items: v.split(";").map((x) => x.trim()).filter(Boolean).slice(0, 6) })} />
                    </Row>
                  ) : (
                    <Row label="Texte principal">
                      <TextInput value={sc.title} onChange={(title) => setScene(sc.id, { title: title.slice(0, 120) })} />
                    </Row>
                  )}
                  <Row label="Texte secondaire">
                    <TextInput value={sc.subtitle} onChange={(subtitle) => setScene(sc.id, { subtitle: subtitle.slice(0, 160) })} placeholder="(facultatif)" />
                  </Row>
                  {sc.layout === "carte" ? (
                    <Row label="Image ou logo" hint="Uniquement des fichiers présents sur ce PC">
                      <Select value={sc.media ? `${sc.media.kind}:${sc.media.path}` : ""} options={[{ id: "", label: "Aucune : composition typographique" }, ...media.map((m) => ({ id: `${m.media.kind}:${m.media.path}`, label: m.name }))]} onChange={(v) => setScene(sc.id, { media: media.find((m) => `${m.media.kind}:${m.media.path}` === v)?.media ?? null })} />
                    </Row>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    <Row label="Entrée">
                      <Select value={sc.enter} options={[{ id: "fondu", label: "Fondu" }, { id: "montee", label: "Montée légère" }, { id: "revelation", label: "Révélation" }]} onChange={(enter) => setScene(sc.id, { enter })} />
                    </Row>
                    <Row label="Sortie">
                      <Select value={sc.exit} options={[{ id: "fondu", label: "Fondu" }, { id: "rapide", label: "Rapide" }]} onChange={(exit) => setScene(sc.id, { exit })} />
                    </Row>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Row label="Fond">
                      <Select
                        value={sc.gradient === "uni" ? "uni" : (sc.gradient ?? "projet")}
                        options={[{ id: "projet", label: "Règle du projet" }, { id: "uni", label: "Couleur unie" }, ...GRADIENTS.map((x) => ({ id: x.id, label: `Dégradé ${x.name}` }))]}
                        onChange={(v) => setScene(sc.id, { gradient: v === "projet" ? null : v })}
                      />
                    </Row>
                    <Row label="Grille">
                      <Select
                        value={sc.grid ?? "auto"}
                        options={[{ id: "auto", label: `Automatique${placed && !sc.grid ? ` (${GRIDS[placed.grid].label})` : ""}` }, ...GRID_IDS.map((id) => ({ id, label: GRIDS[id].label }))]}
                        onChange={(v) => setScene(sc.id, { grid: v === "auto" ? null : (v as GridId) })}
                      />
                    </Row>
                  </div>
                  <Toggle label="Couleurs propres à cette scène" checked={sc.palette !== null} onChange={(v) => setScene(sc.id, { palette: v ? { ...style.palette } : null })} />
                  {sc.palette ? (
                    <div className="grid grid-cols-2 gap-2">
                      {COLOR_FIELDS.map((f) => (
                        <Row key={f.key} label={f.label}>
                          <ColorInput value={style.palette[f.key]} onChange={(v) => setScene(sc.id, { palette: { ...sc.palette, [f.key]: v } })} />
                        </Row>
                      ))}
                    </div>
                  ) : null}
                  <Toggle label="Garder le visage (scène non affichée)" checked={sc.keepFace} onChange={(keepFace) => setScene(sc.id, { keepFace })} />
                  <div className="flex flex-wrap gap-2">
                    {placed ? <Button variant="ghost" onClick={() => onSeek(placed.start)}>Voir</Button> : null}
                    {sc.layout !== "phrase" ? (
                      <Button variant="secondary" onClick={() => setScene(sc.id, { layout: "phrase", media: null, items: [], title: shortPhrase(sentence, 8) ?? sc.title, subtitle: "" })}>
                        Remplacer par une pause éditoriale
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      onClick={() => setG((cur) => ({ scenes: cur.scenes.map((x) => ((x.layout === "nom") === (sc.layout === "nom") ? { ...x, preset: sc.preset, palette: sc.palette } : x)) }))}
                    >
                      Appliquer ce style aux scènes compatibles
                    </Button>
                    <Button variant="ghost" onClick={() => setScene(sc.id, { preset: null, palette: null, gradient: null, grid: null })}>
                      Réinitialiser le style
                    </Button>
                    <Button variant="danger" onClick={() => setG((cur) => ({ scenes: cur.scenes.filter((x) => x.id !== sc.id) }))}>
                      Supprimer
                    </Button>
                  </div>
                </li>
              );
            })}
        </ul>
      </Section>
    </>
  );
};
