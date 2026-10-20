"use client";
import React, { useMemo, useState } from "react";
import { BROLL_CATEGORIES, BROLL_TEMPLATES, type BrollCategoryId, type BrollTemplate, enumerationAt, passageFor, sceneFromTemplate, searchTemplates, sentenceAt, suggestTemplates, templateUnfitReason } from "../../editor/broll-library";
import { THEMATIC_PALETTES } from "../../editor/design-system";
import { srcToEditForward } from "../../editor/timeline";
import type { EditPlan, GraphicScene, Word } from "../../editor/types";
import { fmtTime } from "./api";
import { Button, Section, TextInput } from "./ui";

/** Vignette de style (couleurs et typographie du modèle) : l'aperçu animé réel se joue dans le lecteur. */
const Swatch: React.FC<{ t: BrollTemplate }> = ({ t }) => {
  const p = THEMATIC_PALETTES.find((x) => x.id === t.paletteId)?.palette;
  if (!p) return null;
  return (
    <div className="flex h-14 w-20 shrink-0 flex-col justify-between rounded-md p-1.5" style={{ background: p.background }} aria-hidden>
      <span className="text-[13px] font-black leading-none" style={{ color: p.text }}>
        {t.layout === "chiffre" ? "250" : "Aa"}
      </span>
      <span className="h-1 w-8 rounded-full" style={{ background: p.accent }} />
    </div>
  );
};

/**
 * Bibliothèque B-roll graphique : recherche, catégories, modèles conseillés pour la phrase sous la tête
 * de lecture. « Aperçu » joue la scène dans le lecteur sans rien enregistrer ; « Insérer » l'ajoute au
 * montage comme une scène ordinaire (modifiable ensuite dans « Scènes du montage »).
 */
export const BrollLibrary: React.FC<{
  words: Word[];
  currentSrc: number | null;
  plan: EditPlan | null;
  preview: GraphicScene | null;
  onPreview: (scene: GraphicScene | null, editSec?: number) => void;
  onInsert: (scene: GraphicScene) => void;
  inserted: Set<string>;
}> = ({ words, currentSrc, plan, preview, onPreview, onInsert, inserted }) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<BrollCategoryId | null>(null);
  const sentence = useMemo(() => (words.length && currentSrc !== null ? sentenceAt(words, currentSrc) : null), [words, currentSrc]);
  const text = sentence?.map((w) => w.text).join(" ") ?? "";
  // Seuls les modèles qui conviennent réellement au passage sont conseillés.
  // Énumération prononcée autour de la tête de lecture : conseillée en premier (elle couvre plusieurs passages).
  const enumeration = useMemo(() => (words.length && currentSrc !== null ? enumerationAt(words, currentSrc) : null), [words, currentSrc]);
  const suggestions = useMemo(() => {
    if (!text || !sentence) return [];
    const fromText = suggestTemplates(text).filter((s) => !templateUnfitReason(BROLL_TEMPLATES.find((t) => t.id === s.id)!, sentence));
    const enumSuggestion = enumeration ? [{ id: "enumeration", reason: `Énumération : ${enumeration.length} éléments prononcés à la suite.` }] : [];
    return [...enumSuggestion, ...fromText].slice(0, 3);
  }, [text, sentence, enumeration]);
  const results = searchTemplates(query, category);
  const editStart = sentence && plan ? srcToEditForward(plan.timeline, sentence[0].start, sentence[sentence.length - 1].end) : null;
  const cat = BROLL_CATEGORIES.find((c) => c.id === category);

  const card = (t: BrollTemplate, reason?: string) => {
    // Chaque modèle illustre son propre passage (l'énumération entière pour l'énumération synchronisée).
    const passage = currentSrc !== null && words.length ? passageFor(t, words, currentSrc) : null;
    const scene = passage ? sceneFromTemplate(t, passage) : null;
    const unfit = passage ? templateUnfitReason(t, passage) : null;
    const passageStart = passage && plan ? srcToEditForward(plan.timeline, passage[0].start, passage[passage.length - 1].end) : null;
    const isPreview = !!scene && preview?.id === scene.id;
    const done = !!scene && inserted.has(scene.id);
    return (
      <li key={t.id} className={`flex gap-3 rounded-lg border p-2 ${isPreview ? "border-brand bg-brand/10" : "border-line bg-surface"}`}>
        <Swatch t={t} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-semibold text-ink">{t.name}</p>
          <p className="text-xs text-ink-muted">{reason ?? t.intent}</p>
          {unfit ? <p className="text-xs text-amber-300">Ne convient pas à ce passage : {unfit}</p> : null}
          <div className="flex flex-wrap gap-1.5">
            <Button variant="ghost" disabled={!scene || passageStart === null} onClick={() => onPreview(isPreview ? null : scene, passageStart ?? undefined)}>
              {isPreview ? "Fermer l'aperçu" : "Aperçu"}
            </Button>
            <Button
              variant="primary"
              disabled={!scene || done}
              onClick={() => {
                onInsert(scene!);
                onPreview(null);
              }}
            >
              {done ? "Inséré" : "Insérer"}
            </Button>
          </div>
        </div>
      </li>
    );
  };

  return (
    <Section title="Bibliothèque B-roll" hint="Modèles de scènes graphiques appliqués à la phrase sous la tête de lecture. Le contenu reprend les mots prononcés ; la scène suit les coupes.">
      {!words.length ? (
        <p className="text-xs text-ink-muted">Transcrivez d&apos;abord la vidéo : les modèles s&apos;appliquent à une phrase prononcée.</p>
      ) : sentence ? (
        <p className="rounded-md border border-line bg-night-sunken px-2 py-1.5 text-xs text-ink-soft">
          Phrase ciblée{editStart !== null ? ` (${fmtTime(editStart)})` : " (coupée du montage)"} : « {text} »
        </p>
      ) : null}

      {sentence && !suggestions.length ? <p className="text-xs text-ink-muted">Aucun modèle ne convient à ce passage tel quel (trop long ou sans contenu adapté) : déplacez la tête de lecture sur une phrase plus courte.</p> : null}
      {suggestions.length ? (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">Conseillés pour cette phrase</p>
          <ul className="space-y-2">{suggestions.map((s) => card(BROLL_TEMPLATES.find((t) => t.id === s.id)!, s.reason))}</ul>
        </div>
      ) : null}

      <div className="space-y-2 pt-2">
        <TextInput value={query} onChange={setQuery} placeholder="Rechercher : chiffre, étapes, lieu, question…" />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Catégories">
          <button type="button" onClick={() => setCategory(null)} className={`rounded-full border px-2.5 py-0.5 text-xs ${category === null ? "border-brand bg-brand text-night" : "border-line text-ink-soft hover:bg-white/5"}`}>
            Toutes
          </button>
          {BROLL_CATEGORIES.map((c) => (
            <button key={c.id} type="button" title={c.note} onClick={() => setCategory(c.id)} className={`rounded-full border px-2.5 py-0.5 text-xs ${category === c.id ? "border-brand bg-brand text-night" : "border-line text-ink-soft hover:bg-white/5"} ${c.available ? "" : "opacity-60"}`}>
              {c.label}
              {c.available ? "" : " · bientôt"}
            </button>
          ))}
        </div>
        {cat && !cat.available ? <p className="text-xs text-ink-muted">{cat.note}</p> : null}
        {results.length ? <ul className="space-y-2">{results.map((t) => card(t))}</ul> : cat?.available !== false ? <p className="text-xs text-ink-muted">Aucun modèle ne correspond.</p> : null}
      </div>
    </Section>
  );
};
