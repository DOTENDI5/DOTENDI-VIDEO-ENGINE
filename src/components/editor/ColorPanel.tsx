"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { gradeIntensity } from "../../editor/grading-plan";
import { type CubeLut, applyLutToPixels, parseCube } from "../../editor/lut";
import type { ColorGrade, MediaRef, ProjectSettings } from "../../editor/types";
import type { AssetEntry } from "../../library/types";
import { type ProjectState } from "./api";
import { Badge, Button, Row, Section, Select, Slider, Toggle } from "./ui";

type Upd = (fn: (s: ProjectSettings) => ProjectSettings) => void;

/** Image d'origine + LUT appliquée dans le navigateur (même calcul que FFmpeg, vérifié par test). */
const Compare: React.FC<{ projectId: string; srcTime: number; lut: CubeLut | null; intensity: number }> = ({ projectId, srcTime, lut, intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [original, setOriginal] = useState<ImageData | null>(null);
  const [split, setSplit] = useState(0.5);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/editor/projects/${projectId}/frame?t=${srcTime.toFixed(2)}&w=432`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({ error: `code ${res.status}` }))).error);
      const img = await createImageBitmap(await res.blob());
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      setOriginal(ctx.getImageData(0, 0, img.width, img.height));
      setLoadedAt(srcTime);
    } catch (e) {
      setError(`Image indisponible : ${(e as Error).message}`);
    }
  }, [projectId, srcTime]);

  useEffect(() => {
    if (!original) void load();
  }, [original, load]);

  // Redessin à chaque changement d'intensité / de LUT / de séparation.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !original) return;
    c.width = original.width;
    c.height = original.height;
    const ctx = c.getContext("2d")!;
    const graded = new ImageData(new Uint8ClampedArray(original.data), original.width, original.height);
    if (lut) applyLutToPixels(graded.data, 4, lut, intensity);
    ctx.putImageData(original, 0, 0);
    const x = Math.round(original.width * split);
    ctx.putImageData(graded, 0, 0, x, 0, original.width - x, original.height);
    ctx.fillStyle = "#FFD23F";
    ctx.fillRect(x - 1, 0, 2, original.height);
  }, [original, lut, intensity, split]);

  return (
    <div className="grid gap-2">
      {error ? <p className="text-xs text-red-300">{error}</p> : null}
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <span>Gauche : original · Droite : étalonné ({Math.round(intensity * 100)} %)</span>
        <Button variant="ghost" onClick={() => void load()}>
          Image à la position actuelle
        </Button>
        {loadedAt !== null ? <span>(image à {loadedAt.toFixed(2)} s de la source)</span> : null}
      </div>
      <canvas ref={canvasRef} className="max-h-[420px] w-auto max-w-full self-start rounded border border-white/10 bg-black" />
      <Row label="Séparation avant / après">
        <Slider value={split} min={0} max={1} step={0.01} onChange={setSplit} />
      </Row>
    </div>
  );
};

const GradeControls: React.FC<{ title: string; grade: ColorGrade; luts: AssetEntry[]; onChange: (g: ColorGrade) => void }> = ({ title, grade, luts, onChange }) => {
  const current = luts.find((l) => l.path === grade.lut?.path) ?? null;
  return (
    <div className="grid gap-2 rounded-lg border border-white/10 p-3">
      <p className="text-sm font-semibold text-white">{title}</p>
      <Toggle label="Appliquer une LUT" checked={grade.enabled} disabled={!grade.lut} onChange={(enabled) => onChange({ ...grade, enabled })} />
      <Row label="LUT">
        <Select
          value={grade.lut?.path ?? ""}
          options={[{ id: "", label: luts.length ? "— aucune —" : "— aucune LUT dans la bibliothèque —" }, ...luts.map((l) => ({ id: l.path, label: `${l.name}${l.subcategory ? ` · ${l.subcategory}` : ""}` }))]}
          onChange={(p) => onChange(p ? { ...grade, lut: { kind: "builtin", path: p } as MediaRef, enabled: true } : { ...grade, lut: null, enabled: false })}
        />
      </Row>
      <Row label="Intensité" hint="0 % = image d'origine, 100 % = look complet">
        <Slider value={Math.round(grade.intensity * 100)} min={0} max={100} step={1} digits={0} unit=" %" onChange={(v) => onChange({ ...grade, intensity: v / 100 })} />
      </Row>
      {current ? (
        <div className="flex flex-wrap gap-1 text-xs">
          <Badge tone="info">{current.subcategory ?? "catégorie non renseignée"}</Badge>
          {current.license.status === "documentee" ? <Badge tone="ok">licence : {current.license.name}</Badge> : <Badge tone="err">licence inconnue</Badge>}
          {current.lut ? <Badge tone="info">3D, {current.lut.size}³</Badge> : null}
        </div>
      ) : null}
      <Button variant="ghost" className="w-fit" onClick={() => onChange({ enabled: false, lut: null, intensity: 1 })}>
        Réinitialiser
      </Button>
    </div>
  );
};

export const ColorPanel: React.FC<{
  s: ProjectSettings;
  set: Upd;
  state: ProjectState;
  catalog: AssetEntry[] | null;
  currentSrc: number;
  missing: string[];
  onPrepare: () => void;
  preparing: boolean;
}> = ({ s, set, state, catalog, currentSrc, missing, onPrepare, preparing }) => {
  const luts = (catalog ?? []).filter((a) => a.type === "lut" && a.validation.errors.length === 0);
  const invalid = (catalog ?? []).filter((a) => a.type === "lut" && a.validation.errors.length > 0);
  const [lut, setLut] = useState<CubeLut | null>(null);
  const [lutError, setLutError] = useState<string | null>(null);
  const selected = luts.find((l) => l.path === s.color.lut?.path) ?? null;
  useEffect(() => {
    setLut(null);
    setLutError(null);
    if (!selected) return;
    fetch(`/api/library/file/${encodeURIComponent(selected.id)}`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`code ${r.status}`))))
      .then((txt) => setLut(parseCube(txt)))
      .catch((e: Error) => setLutError(`LUT illisible : ${e.message}`));
  }, [selected]);
  const c = state.project.info.color;

  return (
    <>
      <Section title="Espace colorimétrique de la source" hint="Le pipeline actuel est SDR Rec.709 8 bits (sortie H.264 yuv420p). Un look « cinématographique » n'est pas un traitement HDR.">
        {c ? (
          <div className="flex flex-wrap gap-1 text-xs">
            <Badge tone={c.hdr ? "err" : "ok"}>{c.hdr ? "HDR" : "SDR"}</Badge>
            <Badge tone="info">matrice {c.space ?? "non indiquée"}</Badge>
            <Badge tone="info">transfert {c.transfer ?? "?"}</Badge>
            <Badge tone="info">primaires {c.primaries ?? "?"}</Badge>
            <Badge tone="info">niveaux {c.range === "pc" ? "pleins" : c.range === "tv" ? "TV" : "?"}</Badge>
            <Badge tone="info">{c.bitDepth ?? "?"} bits</Badge>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">Métadonnées non lues (projet importé avant cette version) : SDR Rec.709 supposé.</p>
        )}
        {c?.hdr ? <p className="text-xs text-red-300">Source HDR : l&apos;étalonnage par LUT est refusé (conversion de tons non implémentée). Voir la documentation pour un vrai export HDR.</p> : null}
      </Section>

      <Section title="Étalonnage par LUT" hint="LUTs 3D .cube de public/assets/luts/. Appliquées par FFmpeg (lut3d) au rendu ; l'aperçu ci-dessous utilise le même calcul.">
        {luts.length === 0 ? <p className="text-xs text-zinc-400">Aucune LUT valide dans la bibliothèque. Ajoutez des fichiers .cube (voir BIBLIOTHEQUE.md) puis actualisez le catalogue.</p> : null}
        {invalid.map((a) => (
          <p key={a.id} className="text-xs text-red-300">
            LUT ignorée « {a.name} » : {a.validation.errors.join(" ")}
          </p>
        ))}
        <GradeControls title="Vidéo principale" grade={s.color} luts={luts} onChange={(color) => set((cur) => ({ ...cur, color }))} />
        {lutError ? <p className="text-xs text-red-300">{lutError}</p> : null}
        {selected && s.color.enabled ? <Compare projectId={state.project.id} srcTime={currentSrc} lut={lut} intensity={gradeIntensity(s.color.intensity)} /> : null}
        {s.brolls.length ? (
          <details className="rounded-lg border border-white/10 p-2">
            <summary className="cursor-pointer text-sm text-zinc-200">
              B-rolls ({s.brolls.length}) — chacun peut avoir sa propre LUT ({s.brolls.filter((b) => b.color?.enabled).length} étalonné(s))
            </summary>
            <div className="mt-2 grid gap-2">
              {s.brolls.map((b) => (
                <GradeControls
                  key={b.id}
                  title={`B-roll « ${b.media.path.split("/").pop()} » à ${b.start.toFixed(1)} s`}
                  grade={b.color ?? { enabled: false, lut: null, intensity: 1 }}
                  luts={luts}
                  onChange={(color) => set((cur) => ({ ...cur, brolls: cur.brolls.map((x) => (x.id === b.id ? { ...x, color } : x)) }))}
                />
              ))}
            </div>
          </details>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={preparing || missing.length === 0} onClick={onPrepare}>
            {preparing ? "Préparation…" : "Préparer l'aperçu étalonné"}
          </Button>
          <span className="text-xs text-zinc-400">
            {missing.length
              ? `Le lecteur montre l'original pour ${missing.length} média(s) : préparez l'aperçu (FFmpeg) pour voir exactement le rendu. L'export l'applique de toute façon.`
              : "Le lecteur montre la version étalonnée qui sera exportée."}
          </span>
        </div>
      </Section>
    </>
  );
};
