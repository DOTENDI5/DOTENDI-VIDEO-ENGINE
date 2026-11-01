"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { mobileLegibility } from "../../library/font-parse";
import type { AssetEntry, AssetType, Pack, SfxRole, UserMetadata } from "../../library/types";
import { Badge, Button, Row, Section, Select, TextInput, Toggle } from "../editor/ui";
import { AssetPreview, FontSample } from "./AssetPreview";
import { type LibraryView, TYPE_LABELS, libraryApi } from "./libraryApi";

const TABS = [
  { id: "ressources", label: "Ressources" },
  { id: "packs", label: "Packs thématiques" },
  { id: "mes-packs", label: "Mes packs" },
  { id: "polices", label: "Comparatif des polices" },
  { id: "rapport", label: "Rapport du catalogue" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const ROLE_LABELS: Record<SfxRole, string> = {
  rise: "Montée (rise)",
  "cinematic-rise": "Montée cinématique",
  impact: "Impact",
  hit: "Hit",
  whoosh: "Whoosh",
  pop: "Pop",
  click: "Click",
  transition: "Transition",
  notification: "Notification",
  ambiance: "Ambiance",
  reveal: "Révélation",
  success: "Validation / résultat",
};

const fmtDur = (s: number | null) => (s === null ? "durée inconnue" : s < 60 ? `${s.toFixed(2)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const fmtSize = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} Mo` : `${Math.round(n / 1e3)} Ko`);
const list = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean);

const StatusBadge: React.FC<{ a: AssetEntry }> = ({ a }) =>
  a.validation.status === "ok" ? <Badge tone="ok">complet</Badge> : a.validation.status === "erreur" ? <Badge tone="err">erreur</Badge> : <Badge tone="warn">à compléter</Badge>;

const LicenseBadge: React.FC<{ a: AssetEntry }> = ({ a }) =>
  a.origin === "systeme" ? <Badge tone="info">police système</Badge> : a.verified && a.license.name && a.license.url ? <Badge tone="ok">licence vérifiée</Badge> : a.autorisationProprietaire ? <Badge tone="warn">autorisée par le propriétaire · licence non vérifiée</Badge> : a.license.status === "documentee" ? <Badge tone="ok">licence documentée</Badge> : <Badge tone="err">licence inconnue</Badge>;

/** Formulaire des métadonnées saisies : seule source qui peut confirmer ce qu'un fichier contient. */
const MetadataForm: React.FC<{ a: AssetEntry; onSaved: () => void }> = ({ a, onSaved }) => {
  const userTags = a.tags.filter((t) => t.source === "utilisateur").map((t) => t.value);
  const [f, setF] = useState({
    tags: userTags.join(", "),
    keywords: a.keywords.join(", "),
    mood: a.mood.join(", "),
    emotion: a.emotion.join(", "),
    useCases: a.useCases.join(", "),
    verifiedSubjects: a.verifiedSubjects.join(", "),
    intensity: a.intensity ?? 0,
    energy: a.energy ?? 0,
    role: (a.roleHypotheses[0]?.confidence === 1 ? a.roleHypotheses[0].role : "") as SfxRole | "",
    licenseName: a.license.name ?? "",
    licenseSource: a.license.source ?? "",
    licenseUrl: a.license.url ?? "",
    restrictions: a.license.restrictions ?? "",
    verified: a.verified,
    notes: a.notes ?? "",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    setMsg(null);
    const meta: UserMetadata = {
      tags: list(f.tags),
      keywords: list(f.keywords),
      mood: list(f.mood),
      emotion: list(f.emotion),
      useCases: list(f.useCases),
      verifiedSubjects: list(f.verifiedSubjects),
      intensity: f.intensity || undefined,
      energy: f.energy || undefined,
      role: f.role || undefined,
      license: { name: f.licenseName, source: f.licenseSource, url: f.licenseUrl, restrictions: f.restrictions },
      verified: f.verified,
      notes: f.notes,
    };
    try {
      await libraryApi.saveMeta(a.id, meta);
      setMsg("Enregistré. Catalogue actualisé.");
      onSaved();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const field = (key: keyof typeof f, label: string, hint?: string) => (
    <Row label={label} hint={hint}>
      <TextInput value={String(f[key])} onChange={(v) => setF({ ...f, [key]: v })} />
    </Row>
  );
  return (
    <Section title="Métadonnées saisies" hint="Ce que vous saisissez ici prime sur toute hypothèse. Listes séparées par des virgules.">
      {field("tags", "Tags")}
      {field("keywords", "Mots-clés", "Mots prononcés qui doivent appeler cette ressource")}
      {field("mood", "Ambiance", "ex. calme, motivation, tension")}
      {field("emotion", "Émotion")}
      {field("useCases", "Cas d'utilisation")}
      {a.type === "broll" || a.type === "image" ? field("verifiedSubjects", "Sujets visibles vérifiés", "Uniquement ce que vous avez vu dans le fichier") : null}
      {a.type === "sfx" ? (
        <Row label="Rôle confirmé" hint="Après écoute">
          <Select value={f.role} options={[{ id: "" as SfxRole | "", label: "— non confirmé —" }, ...Object.entries(ROLE_LABELS).map(([id, label]) => ({ id: id as SfxRole, label }))]} onChange={(role) => setF({ ...f, role })} />
        </Row>
      ) : null}
      <Row label="Intensité / énergie (1 à 5)" hint="0 = non renseigné">
        <span className="flex gap-2">
          <input type="number" min={0} max={5} className="w-16 rounded border border-white/15 bg-night-raised px-2 py-1 text-sm text-white" value={f.intensity} onChange={(e) => setF({ ...f, intensity: Number(e.target.value) })} />
          <input type="number" min={0} max={5} className="w-16 rounded border border-white/15 bg-night-raised px-2 py-1 text-sm text-white" value={f.energy} onChange={(e) => setF({ ...f, energy: Number(e.target.value) })} />
        </span>
      </Row>
      {field("licenseName", "Licence", "ex. Pixabay Content License — uniquement si documentée")}
      {field("licenseSource", "Origine / source")}
      {field("licenseUrl", "Lien vers la licence")}
      {field("restrictions", "Restrictions")}
      {field("notes", "Notes")}
      <Toggle label="J'ai vérifié cette ressource (écoute / visionnage)" checked={f.verified} onChange={(v) => setF({ ...f, verified: v })} />
      <div className="flex items-center gap-3">
        <Button variant="primary" disabled={saving} onClick={() => void save()}>
          {saving ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {msg ? <span className="text-xs text-zinc-300">{msg}</span> : null}
      </div>
    </Section>
  );
};

const AssetDetail: React.FC<{ a: AssetEntry; packs: LibraryView["userPacks"]; onChanged: () => void }> = ({ a, packs, onChanged }) => {
  const [packMsg, setPackMsg] = useState<string | null>(null);
  const compatible = packs.filter((p) => p.kind === "mixte" || p.kind === a.type);
  return (
    <div className="space-y-4">
      <div>
        <p className="text-lg font-semibold text-white break-words">{a.name}</p>
        <p className="text-xs text-zinc-500 break-all">{a.path}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone="info">{TYPE_LABELS[a.type]}</Badge>
          <StatusBadge a={a} />
          <LicenseBadge a={a} />
          {a.verified ? <Badge tone="ok">vérifié</Badge> : null}
          {a.duplicateOf.length ? <Badge tone="warn">doublon</Badge> : null}
        </div>
      </div>
      <AssetPreview asset={a} />
      <Section title="Informations mesurées">
        <ul className="space-y-1 text-xs text-zinc-300">
          <li>Format {a.format.toUpperCase()} · {fmtSize(a.sizeBytes)} · {fmtDur(a.durationSec)}</li>
          {a.width ? <li>{a.width}×{a.height}{a.fps ? ` · ${a.fps} i/s` : ""}</li> : null}
          {a.sampleRate ? <li>{a.sampleRate} Hz · {a.channels} canal(aux)</li> : null}
          {a.audio ? (
            <li>
              Crête {a.audio.peakDb} dB · efficace {a.audio.rmsDb} dB · attaque {Math.round(a.audio.attackSec * 1000)} ms · maximum à {Math.round(a.audio.peakPosition * 100)} % · pente {a.audio.slopeDbPerSec} dB/s · périodicité {a.audio.periodicity}
              {a.audio.integratedLufs !== null ? ` · sonie ${a.audio.integratedLufs} LUFS` : ""}
            </li>
          ) : null}
          {a.video ? <li>Changements de plan détectés : {a.video.sceneChanges.length ? a.video.sceneChanges.map((s) => `${s} s`).join(", ") : "aucun"}</li> : null}
          {a.lottie ? <li>Lottie {a.lottie.version ?? "?"} · {a.lottie.frames} images à {a.lottie.fps} i/s · {a.lottie.layers} calque(s){a.lottie.hasImages ? " · ⚠ images externes" : ""}</li> : null}
          {a.font ? (
            <>
              <li>
                {a.font.family} {a.font.subfamily} · graisse {a.font.weight ?? "?"} · {a.font.serif === null ? "empattements non déclarés" : a.font.serif ? "avec empattements" : "sans empattements"} · hauteur d&apos;x {a.font.xHeightRatio ?? "?"}
              </li>
              <li>Lisibilité mobile (heuristique) : {mobileLegibility(a.font).score}/100 — {mobileLegibility(a.font).reasons.join(" ; ")}</li>
            </>
          ) : null}
        </ul>
      </Section>
      {a.type === "sfx" ? (
        <Section title="Rôle sonore — hypothèses" hint="Combinaison du nom de fichier et de la mesure du signal. Ce ne sont pas des certitudes : écoutez avant de confirmer.">
          {a.roleHypotheses.length === 0 ? <p className="text-xs text-zinc-500">Aucun indice : rôle inconnu.</p> : null}
          {a.roleHypotheses.map((h) => (
            <div key={h.role} className="text-xs text-zinc-300">
              <span className="font-semibold text-white">{ROLE_LABELS[h.role]}</span> — confiance {h.confidence}
              <ul className="ml-4 list-disc text-zinc-400">
                {h.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          ))}
        </Section>
      ) : null}
      <Section title="Tags">
        <div className="flex flex-wrap gap-1">
          {a.tags.length === 0 ? <span className="text-xs text-zinc-500">Aucun tag.</span> : null}
          {a.tags.map((t) => (
            <span key={`${t.source}-${t.value}`} title={`source : ${t.source}`} className={`rounded px-1.5 py-0.5 text-[11px] ${t.source === "utilisateur" ? "bg-brand/20 text-brand-soft" : "bg-white/5 text-zinc-400 italic"}`}>
              {t.value}
            </span>
          ))}
        </div>
        <p className="text-[11px] text-zinc-500">En italique : hypothèse (nom de fichier / mesure). En rose : saisi par vous.</p>
      </Section>
      <Section title="Licence">
        {a.origin === "systeme" ? <p className="text-xs text-zinc-300">{a.notes}</p> : a.license.status === "inconnue" ? (
          <p className="text-xs text-red-300">Licence non documentée : ne publiez pas cette ressource tant que vous n&apos;avez pas vérifié vos droits.</p>
        ) : (
          <ul className="text-xs text-zinc-300">
            <li>Licence : {a.license.name ?? "—"}</li>
            <li>Source : {a.license.source ?? "—"}</li>
            {a.license.url ? (
              <li>
                Lien :{" "}
                <a className="text-brand underline" href={a.license.url} target="_blank" rel="noreferrer">
                  {a.license.url}
                </a>
              </li>
            ) : null}
            {a.license.restrictions ? <li>Restrictions : {a.license.restrictions}</li> : null}
          </ul>
        )}
      </Section>
      {a.validation.missing.length || a.validation.errors.length ? (
        <Section title="À compléter">
          <ul className="ml-4 list-disc text-xs text-amber-200">
            {a.validation.errors.map((e) => (
              <li key={e} className="text-red-300">
                {e}
              </li>
            ))}
            {a.validation.missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title="Ajouter à un pack">
        {compatible.length === 0 ? <p className="text-xs text-zinc-500">Aucun pack compatible : créez-en un dans l&apos;onglet « Mes packs ».</p> : null}
        <div className="flex flex-wrap gap-2">
          {compatible.map((p) => {
            const inside = p.assetIds.includes(a.id);
            return (
              <Button
                key={p.id}
                variant={inside ? "secondary" : "ghost"}
                onClick={() =>
                  libraryApi
                    .updatePack(p.id, inside ? { remove: a.id } : { add: a.id })
                    .then(() => {
                      setPackMsg(inside ? `Retiré de « ${p.name} ».` : `Ajouté à « ${p.name} ».`);
                      onChanged();
                    })
                    .catch((e: Error) => setPackMsg(e.message))
                }
              >
                {inside ? "✓ " : "+ "}
                {p.name}
              </Button>
            );
          })}
        </div>
        {packMsg ? <p className="text-xs text-zinc-300">{packMsg}</p> : null}
      </Section>
      {a.origin !== "systeme" ? <MetadataForm key={a.id + a.mtimeMs} a={a} onSaved={onChanged} /> : null}
    </div>
  );
};

export const LibraryApp: React.FC = () => {
  const [view, setView] = useState<LibraryView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("ressources");
  const [query, setQuery] = useState("");
  const [type, setType] = useState<AssetType | "tous">("tous");
  const [mood, setMood] = useState("");
  const [license, setLicense] = useState<"toutes" | "documentee" | "inconnue">("toutes");
  const [selected, setSelected] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [newPack, setNewPack] = useState({ name: "", kind: "mixte" as Pack["kind"] });
  const [sampleText, setSampleText] = useState("Été : 1 250 € grâce à « l’œil » !");

  const load = useCallback(async () => {
    try {
      setView(await libraryApi.view());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const assets = useMemo(() => view?.catalog.assets ?? [], [view]);
  const moods = useMemo(() => [...new Set(assets.flatMap((a) => a.mood))].sort(), [assets]);
  const filtered = useMemo(() => {
    const q = query
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
    return assets.filter((a) => {
      if (type !== "tous" && a.type !== type) return false;
      if (mood && !a.mood.includes(mood)) return false;
      if (license !== "toutes" && (a.origin === "systeme" || a.license.status !== license)) return false;
      if (!q) return true;
      const hay = [a.name, a.category, ...a.tags.map((t) => t.value), ...a.keywords, ...a.mood, ...a.emotion, ...a.useCases, ...a.verifiedSubjects, a.font?.family ?? ""]
        .join(" ")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });
  }, [assets, query, type, mood, license]);
  const current = assets.find((a) => a.id === selected) ?? null;
  const byId = (id: string) => assets.find((a) => a.id === id);

  const scan = async () => {
    setScanning(true);
    try {
      await libraryApi.scan();
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setScanning(false);
    }
  };

  if (!view) return <div className="p-10 text-zinc-400">{error ? <span className="text-red-300">{error}</span> : "Chargement de la bibliothèque…"}</div>;
  const report = view.catalog.report;

  return (
    <div className="mx-auto max-w-7xl px-5 py-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand">DOTENDI</p>
          <h1 className="text-2xl font-bold text-white">Bibliothèque de ressources</h1>
          <p className="text-xs text-zinc-500">
            {assets.length} ressource(s) réellement présente(s) · catalogue du {new Date(view.catalog.generatedAt).toLocaleString("fr-FR")} · dossier public/assets/
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/editor" className="rounded-md px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5">
            ← Éditeur
          </a>
          <Button variant="primary" disabled={scanning} onClick={() => void scan()}>
            {scanning ? "Analyse en cours…" : "Actualiser le catalogue"}
          </Button>
        </div>
      </header>
      {error ? <p className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-200">{error}</p> : null}
      <nav className="mb-4 flex flex-wrap gap-1">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-md px-3 py-1.5 text-sm ${tab === t.id ? "bg-brand text-night font-semibold" : "text-zinc-300 hover:bg-white/5"}`}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "ressources" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="min-w-0 space-y-3">
            <div className="grid gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:grid-cols-2">
              <TextInput value={query} onChange={setQuery} placeholder="Rechercher : nom, tag, ambiance, mot-clé…" />
              <Select value={type} options={[{ id: "tous" as AssetType | "tous", label: "Tous les types" }, ...(Object.keys(TYPE_LABELS) as AssetType[]).map((t) => ({ id: t, label: `${TYPE_LABELS[t]} (${report.counts[t]})` }))]} onChange={setType} />
              <Select value={mood} options={[{ id: "", label: moods.length ? "Toutes ambiances" : "Aucune ambiance saisie" }, ...moods.map((m) => ({ id: m, label: m }))]} onChange={setMood} />
              <Select
                value={license}
                options={[
                  { id: "toutes", label: "Toutes licences" },
                  { id: "documentee", label: "Licence documentée" },
                  { id: "inconnue", label: "Licence inconnue" },
                ]}
                onChange={setLicense}
              />
            </div>
            {filtered.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/15 p-4 text-sm text-zinc-400">
                {assets.length === 0
                  ? "La bibliothèque est vide. Déposez des fichiers dans public/assets/ (voir la documentation), puis cliquez sur « Actualiser le catalogue »."
                  : type !== "tous" && report.counts[type] === 0
                    ? `Aucun fichier de type « ${TYPE_LABELS[type]} » dans la bibliothèque (dossier public/assets/${type === "broll" ? "videos/b-roll" : type === "sfx" ? "sound-effects" : type === "music" ? "music" : type === "lottie" ? "lottie" : type === "image" ? "images" : "fonts"}/).`
                    : "Aucune ressource ne correspond à ces filtres."}
              </p>
            ) : null}
            <ul className="space-y-2">
              {filtered.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => setSelected(a.id)} className={`w-full rounded-lg border p-3 text-left ${a.id === selected ? "border-brand/70 bg-brand/10" : "border-white/10 hover:bg-white/5"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-white">{a.font?.family ? `${a.font.family} ${a.font.subfamily ?? ""}` : a.name}</span>
                      <span className="flex shrink-0 gap-1">
                        <Badge tone="info">{TYPE_LABELS[a.type]}</Badge>
                        <LicenseBadge a={a} />
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {a.durationSec !== null ? `${fmtDur(a.durationSec)} · ` : ""}
                      {a.type === "sfx" && a.roleHypotheses[0] ? `rôle supposé : ${ROLE_LABELS[a.roleHypotheses[0].role]} (${a.roleHypotheses[0].confidence}) · ` : ""}
                      {a.mood.length ? `ambiance : ${a.mood.join(", ")} · ` : ""}
                      {a.validation.status === "ok" ? "complet" : `à compléter : ${a.validation.missing.length + a.validation.errors.length} point(s)`}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            {current ? <AssetDetail a={current} packs={view.userPacks} onChanged={() => void load()} /> : <p className="text-sm text-zinc-500">Sélectionnez une ressource pour l&apos;écouter, la voir et compléter ses informations.</p>}
          </div>
        </div>
      ) : null}

      {tab === "packs" ? (
        <div className="grid gap-4 md:grid-cols-2">
          {view.themePacks.map((p) => (
            <Section key={p.id} title={`${p.kind === "music" ? "Musique" : p.kind === "broll" ? "B-roll" : "Polices"} — ${p.name}`} hint={p.description}>
              <div>
                <Badge tone={p.coverage === "vide" ? "err" : p.coverage === "faible" ? "warn" : "ok"}>{p.coverage === "vide" ? "vide" : p.coverage === "faible" ? `couverture faible (${p.assetIds.length})` : `${p.assetIds.length} ressource(s)`}</Badge>
              </div>
              {p.assetIds.map((id) => {
                const a = byId(id);
                return a ? (
                  <div key={id} className="grid gap-1 rounded border border-white/10 p-2">
                    <span className="text-sm text-white">{a.font?.family ? `${a.font.family} ${a.font.subfamily ?? ""}` : a.name}</span>
                    <span className="text-[11px] text-zinc-400">{p.reasons[id]}</span>
                    <AssetPreview asset={a} compact />
                  </div>
                ) : null;
              })}
              {p.coverage !== "correct" ? (
                <p className="text-xs text-zinc-400">
                  {p.coverage === "vide" ? "Aucun fichier disponible pour ce thème. " : ""}Pistes de recherche : {p.searchKeywords.map((k) => `« ${k} »`).join(", ")}.
                  {p.kind === "font" ? " Polices Google Fonts possibles (téléchargement non automatique ; licence à vérifier sur la page de chaque famille, en majorité SIL OFL)." : " Vérifiez la licence avant tout téléchargement."}
                </p>
              ) : null}
            </Section>
          ))}
        </div>
      ) : null}

      {tab === "mes-packs" ? (
        <div className="space-y-4">
          <Section title="Créer un pack">
            <div className="flex flex-wrap gap-2">
              <TextInput value={newPack.name} onChange={(name) => setNewPack({ ...newPack, name })} placeholder="Nom du pack" />
              <Select value={newPack.kind} options={[{ id: "mixte" as Pack["kind"], label: "Mixte" }, ...(Object.keys(TYPE_LABELS) as AssetType[]).map((t) => ({ id: t as Pack["kind"], label: TYPE_LABELS[t] }))]} onChange={(kind) => setNewPack({ ...newPack, kind })} />
              <Button
                variant="primary"
                disabled={!newPack.name.trim()}
                onClick={() =>
                  libraryApi
                    .createPack(newPack.name, newPack.kind, "")
                    .then(() => {
                      setNewPack({ name: "", kind: "mixte" });
                      return load();
                    })
                    .catch((e: Error) => setError(e.message))
                }
              >
                Créer
              </Button>
            </div>
          </Section>
          {view.userPacks.length === 0 ? <p className="text-sm text-zinc-500">Aucun pack. Créez-en un, puis ajoutez des ressources depuis leur fiche.</p> : null}
          {view.userPacks.map((p) => (
            <Section key={p.id} title={`${p.name} (${p.kind})`}>
              {p.missingIds.length ? <p className="text-xs text-amber-300">⚠ {p.missingIds.length} ressource(s) de ce pack ne sont plus dans le catalogue (fichier retiré).</p> : null}
              {p.assetIds.length === 0 ? <p className="text-xs text-zinc-500">Pack vide.</p> : null}
              {p.assetIds.map((id) => {
                const a = byId(id);
                return (
                  <div key={id} className="flex items-center justify-between gap-2 text-sm text-zinc-300">
                    <span className="truncate">{a ? a.name : `${id} (absent)`}</span>
                    <Button variant="ghost" onClick={() => libraryApi.updatePack(p.id, { remove: id }).then(load).catch((e: Error) => setError(e.message))}>
                      Retirer
                    </Button>
                  </div>
                );
              })}
              <Button variant="danger" className="w-fit" onClick={() => libraryApi.deletePack(p.id).then(load).catch((e: Error) => setError(e.message))}>
                Supprimer le pack
              </Button>
            </Section>
          ))}
        </div>
      ) : null}

      {tab === "polices" ? (
        <div className="space-y-3">
          <Row label="Texte de comparaison" hint="Testez vos mots longs et vos accents">
            <TextInput value={sampleText} onChange={setSampleText} />
          </Row>
          {assets.filter((a) => a.type === "font").length === 0 ? <p className="text-sm text-zinc-500">Aucune police dans le catalogue.</p> : null}
          {assets
            .filter((a) => a.type === "font" && a.font)
            .map((a) => {
              const l = mobileLegibility(a.font!);
              return (
                <div key={a.id} className="grid gap-2 rounded-xl border border-white/10 p-3 md:grid-cols-[220px_1fr]">
                  <div className="text-xs text-zinc-400">
                    <p className="text-sm font-semibold text-white">
                      {a.font!.family} {a.font!.subfamily}
                    </p>
                    <p>graisse {a.font!.weight ?? "?"} · {a.font!.serif === null ? "?" : a.font!.serif ? "empattements" : "sans empattements"}</p>
                    <p>lisibilité mobile {l.score}/100</p>
                    <p>{a.font!.missingFrenchChars.length ? `⚠ manque : ${a.font!.missingFrenchChars.join(" ")}` : "accents français : complets"}</p>
                    <LicenseBadge a={a} />
                  </div>
                  <div className="min-w-0 space-y-2">
                    <FontSample asset={a} text={sampleText} size={40} />
                    {/* Largeur d'un téléphone (≈ 360 px) : vérifie le retour à la ligne des mots longs. */}
                    <div className="w-[360px] max-w-full rounded border border-white/10 bg-black/40 p-2">
                      <FontSample asset={a} text={sampleText.toLocaleUpperCase("fr-FR")} size={26} />
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      ) : null}

      {tab === "rapport" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Section title="Fichiers décrits mais absents" hint="Présents dans asset-metadata.json, introuvables sur le disque.">
            {report.missingFiles.length ? report.missingFiles.map((p) => <p key={p} className="text-xs text-red-300">{p}</p>) : <p className="text-xs text-zinc-500">Aucun.</p>}
          </Section>
          <Section title="Fichiers ignorés">
            {report.unsupported.length ? report.unsupported.map((u) => <p key={u.path} className="text-xs text-amber-200">{u.path} — {u.reason}</p>) : <p className="text-xs text-zinc-500">Aucun.</p>}
          </Section>
          <Section title="Doublons">
            {report.duplicates.length ? report.duplicates.map((d) => <p key={d.hash} className="text-xs text-amber-200">{d.paths.join("  =  ")}</p>) : <p className="text-xs text-zinc-500">Aucun.</p>}
          </Section>
          <Section title="Erreurs d'analyse">
            {report.errors.length ? report.errors.map((e) => <p key={e.path} className="text-xs text-red-300">{e.path} — {e.error}</p>) : <p className="text-xs text-zinc-500">Aucune.</p>}
          </Section>
          <Section title={`Métadonnées incomplètes (${report.incomplete.length})`}>
            {report.incomplete.map((i) => (
              <p key={i.path} className="text-xs text-zinc-400">
                <span className="text-zinc-200">{i.path.split(/[\\/]/).pop()}</span> : {i.missing.join(", ")}
              </p>
            ))}
          </Section>
        </div>
      ) : null}
    </div>
  );
};
