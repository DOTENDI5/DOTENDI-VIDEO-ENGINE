"use client";
import React, { useMemo, useRef, useState } from "react";
import { stableId } from "../../editor/math";
import type { EditPlan, ProjectSettings } from "../../editor/types";
import { ROLE_TO_CATEGORY } from "../../library/classify";
import { recommendBroll, recommendSfx } from "../../library/recommend";
import type { AssetEntry } from "../../library/types";
import { assetUrl } from "../library/libraryApi";
import { fmtTime } from "./api";
import { Badge, Button, Section } from "./ui";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;

/**
 * Assistant : affiche les suggestions du moteur avec leur raison et leur confiance.
 * Rien n'est appliqué au montage sans clic sur « Accepter » ; « Refuser » masque la suggestion.
 */
export const AssistantPanel: React.FC<{ plan: EditPlan | null; catalog: AssetEntry[] | null; set: Upd; onSeek: (editSec: number) => void; catalogError: string | null }> = ({ plan, catalog, set, onSeek, catalogError }) => {
  const [refused, setRefused] = useState<Set<string>>(new Set());
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfx = useMemo(() => (plan && catalog ? recommendSfx(plan, catalog) : null), [plan, catalog]);
  const broll = useMemo(() => (plan && catalog ? recommendBroll(plan, catalog) : null), [plan, catalog]);
  const byId = (id: string | null) => catalog?.find((a) => a.id === id) ?? null;

  if (catalogError) return <p className="text-sm text-red-300">Bibliothèque indisponible : {catalogError}</p>;
  if (!plan || !catalog || !sfx || !broll) return <p className="text-sm text-zinc-500">Chargement des recommandations…</p>;

  const play = (a: AssetEntry | null) => {
    if (!a) return;
    audioRef.current?.pause();
    audioRef.current = new Audio(assetUrl(a));
    void audioRef.current.play();
  };
  const acceptSfx = (id: string) => {
    const s = sfx.suggestions.find((x) => x.id === id);
    const a = byId(s?.assetId ?? null);
    if (!s || !a) return;
    set((cur) => ({ ...cur, sfx: { ...cur.sfx, enabled: true, manual: [...cur.sfx.manual, { time: s.time, category: ROLE_TO_CATEGORY[s.role][0], volume: 0.8, media: { kind: "builtin", path: a.path }, label: a.name }] } }));
    setAccepted(new Set(accepted).add(id));
  };
  const acceptBroll = (id: string) => {
    const s = broll.suggestions.find((x) => x.id === id);
    const a = byId(s?.assetId ?? null);
    if (!s || !a) return;
    set((cur) => ({
      ...cur,
      brolls: [
        ...cur.brolls,
        { id: stableId("b", a.path, s.time.toFixed(2)), media: { kind: "builtin", path: a.path }, mediaType: a.type === "image" ? "image" : "video", start: s.time, duration: s.duration, srcIn: a.momentsOfInterest[0] ?? 0, mode: "pleinEcran", fit: "cover", fadeSec: 0.2, volume: 0, keepAudio: false, linkedWordId: null },
      ],
    }));
    setAccepted(new Set(accepted).add(id));
  };
  const visibleSfx = sfx.suggestions.filter((s) => !refused.has(s.id) && !accepted.has(s.id));
  const visibleBroll = broll.suggestions.filter((s) => !refused.has(s.id) && !accepted.has(s.id));
  const sfxCount = catalog.filter((a) => a.type === "sfx").length;
  const brollCount = catalog.filter((a) => a.type === "broll" || a.type === "image").length;

  return (
    <>
      <Section title="Suggestions d'effets sonores" hint={`Calculées à partir des événements visuels du montage (zooms, transitions, mots-clés, graphiques) et de ${sfxCount} SFX de la bibliothèque. Le rythme de la parole limite la densité ; les longues pauses restent silencieuses.`}>
        {sfx.missing.length ? (
          <div className="rounded border border-amber-500/30 bg-amber-500/5 p-2 text-xs text-amber-200">
            Rôles demandés mais absents de la bibliothèque (aucun son inventé) :
            <ul className="ml-4 list-disc">
              {sfx.missing.map((m) => (
                <li key={m.role}>
                  {m.role} — {m.count} besoin(s), ex. {m.neededFor}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {visibleSfx.length === 0 ? <p className="text-xs text-zinc-500">{sfx.suggestions.length ? "Toutes les suggestions ont été traitées." : "Aucune suggestion : le montage n'a pas d'événement visuel qui appelle un son, ou la bibliothèque n'a pas de son adapté."}</p> : null}
        {visibleSfx.length > 1 ? (
          <Button className="w-fit" onClick={() => visibleSfx.filter((s) => s.confidence >= 0.6 && s.conflicts.length === 0).forEach((s) => acceptSfx(s.id))}>
            Accepter celles de confiance ≥ 0,6 sans conflit ({visibleSfx.filter((s) => s.confidence >= 0.6 && s.conflicts.length === 0).length})
          </Button>
        ) : null}
        {visibleSfx.map((s) => (
          <div key={s.id} className="grid gap-1 rounded-lg border border-white/10 p-2 text-xs text-zinc-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-white">
                {fmtTime(s.time)} · {s.assetName}
              </span>
              <span className="flex gap-1">
                <Badge tone={s.confidence >= 0.6 ? "ok" : s.confidence >= 0.35 ? "warn" : "err"}>confiance {s.confidence}</Badge>
                <Badge tone="info">{s.trigger.type}</Badge>
              </span>
            </div>
            <p>{s.reason}</p>
            {s.usefulDurationSec !== null ? <p className="text-zinc-500">Durée utile : {s.usefulDurationSec.toFixed(2)} s</p> : null}
            {s.conflicts.map((c) => (
              <p key={c} className="text-amber-300">
                ⚠ {c}
              </p>
            ))}
            <div className="flex flex-wrap gap-1">
              <Button variant="ghost" onClick={() => play(byId(s.assetId))}>
                ▶ Écouter le son
              </Button>
              <Button variant="ghost" onClick={() => onSeek(s.trigger.at)}>
                Voir le moment
              </Button>
              <Button variant="primary" onClick={() => acceptSfx(s.id)}>
                Accepter
              </Button>
              <Button variant="ghost" onClick={() => setRefused(new Set(refused).add(s.id))}>
                Refuser
              </Button>
            </div>
          </div>
        ))}
        {accepted.size ? <p className="text-xs text-emerald-300">{[...accepted].filter((id) => id.startsWith("sug-")).length} son(s) accepté(s) : ajoutés aux SFX manuels (onglet Audio), modifiables ou retirables.</p> : null}
      </Section>

      <Section title="Suggestions de B-roll" hint={`Correspondance entre les mots prononcés et les informations de ${brollCount} média(s). Un sujet vérifié pèse plus qu'un mot du nom de fichier. Au plus un B-roll toutes les 6 s, jamais le même clip à moins de 20 s.`}>
        {brollCount === 0 ? <p className="text-xs text-zinc-400">Aucun B-roll dans la bibliothèque (public/assets/videos/b-roll/). Ajoutez des clips puis actualisez le catalogue.</p> : null}
        {visibleBroll.map((s) => {
          const a = byId(s.assetId);
          return (
            <div key={s.id} className="grid gap-1 rounded-lg border border-white/10 p-2 text-xs text-zinc-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-white">
                  {fmtTime(s.time)} · {s.assetName} ({s.duration} s)
                </span>
                <Badge tone={s.confidence >= 0.6 ? "ok" : "warn"}>confiance {s.confidence}</Badge>
              </div>
              <p className="italic text-zinc-400">« {s.segmentText} »</p>
              <p>{s.reason}</p>
              {a && a.type === "broll" ? <video src={assetUrl(a)} controls preload="none" className="max-h-40 w-fit rounded bg-black" /> : null}
              <div className="flex gap-1">
                <Button variant="ghost" onClick={() => onSeek(s.time)}>
                  Voir le moment
                </Button>
                <Button variant="primary" onClick={() => acceptBroll(s.id)}>
                  Accepter
                </Button>
                <Button variant="ghost" onClick={() => setRefused(new Set(refused).add(s.id))}>
                  Refuser
                </Button>
              </div>
            </div>
          );
        })}
        {brollCount > 0 && broll.uncovered.length ? (
          <p className="text-xs text-zinc-500">
            {broll.uncovered.length} phrase(s) sans média correspondant (laissées sur le visage). Ajoutez des tags ou des sujets vérifiés à vos clips pour améliorer les suggestions.
          </p>
        ) : null}
      </Section>
    </>
  );
};
