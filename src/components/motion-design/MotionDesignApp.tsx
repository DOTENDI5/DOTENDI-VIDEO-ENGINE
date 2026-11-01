"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, ColorInput, Row, Section, Select, Slider, TextInput, Toggle } from "../editor/ui";

type Style = { id: string; numero: number; nom: string; fabrique: string; description: string; preview: string; cles: string[]; roles: string; bonPour: string[]; eviter: string[]; mouvement: string[]; contrat: string[]; defauts: { dureeSec: number; texte: string; sousTexte: string; couleurs: Record<string, string> }; longueurTexte: { min: number; max: number; unite: string } | null; polices: string[]; sfxSuggeres: { categorie: string; raison: string }[] };
type Catalogue = { styles: Style[]; demonstrations: { id: string; type: string; legende: string; url: string }[]; effets: { categorie: string; nombre: number }[]; polices: string[]; formats: { id: string; largeur: number; hauteur: number }[]; medias: { type: "video" | "image" | "musique"; chemin: string; nom: string; licence: string }[]; orchestration: string };
type Validation = { id: string; type: string; question: string; options: string[]; elements: string[] };
type Vue = {
  id: string; statut: string; enCours: boolean; video: string | null; archivee: boolean;
  etapes: { id: string; cerveau: string; statut: string; tentatives: number; erreurs: { code: string; message: string }[] }[];
  plan: { retenus: { element: string; valeur: string; raison: string }[]; ecartes: { element: string; valeur: string; raison: string }[]; avertissements: string[]; reglesDotendi: string[] } | null;
  reperesSons: { t: number; categorie: string; nom: string; raison: string }[];
  rendu: { images: number; dureeRenduMs: number } | null;
  controle: { decision: string; controles: { id: string; ok: boolean; message: string }[]; blocagesLivraison: string[] } | null;
  validations: Validation[];
  decisions: { type: string; choix: string; decideur: string; commentaire: string }[];
};

const ROLES = [["fond", "bg"], ["principale", "c1"], ["secondaire", "c2"], ["accent", "c3"], ["quatrieme", "c4"]] as const;
const LIBELLES: Record<string, string> = { fond: "Fond", principale: "Principale", secondaire: "Secondaire", accent: "Accent", quatrieme: "Quatrième" };
const ETAT: Record<string, "ok" | "warn" | "err" | "info"> = { terminee: "ok", en_cours: "info", en_attente: "info", echouee: "err", attente_humain: "warn" };

/** Parcours Motion Design : bibliothèque (démonstrations du pack) → demande → production réelle → contrôle → décision humaine. */
export const MotionDesignApp: React.FC = () => {
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [styleId, setStyleId] = useState<string | null>(null);
  const [brief, setBrief] = useState("");
  const [objectif, setObjectif] = useState("");
  const [typeVideo, setTypeVideo] = useState("");
  const [da, setDa] = useState("");
  const [couleurs, setCouleurs] = useState<Record<string, string>>({});
  const [typo, setTypo] = useState("");
  const [duree, setDuree] = useState(6);
  const [format, setFormat] = useState("vertical");
  const [texte, setTexte] = useState("");
  const [sousTexte, setSousTexte] = useState("");
  const [fond, setFond] = useState("");
  const [musique, setMusique] = useState("");
  const [sons, setSons] = useState(true);
  const [mission, setMission] = useState<string | null>(null);
  const [vue, setVue] = useState<Vue | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [cle, setCle] = useState("");
  const [commentaire, setCommentaire] = useState("");

  useEffect(() => {
    fetch("/api/motion-design/catalogue").then((r) => r.json()).then((j) => (j.ok ? setCat(j.data) : setErreur(j.error))).catch((e) => setErreur(String(e)));
    try { setCle(localStorage.getItem("dotendi-cle-humaine") ?? ""); } catch { /* stockage indisponible */ }
  }, []);
  const style = useMemo(() => cat?.styles.find((s) => s.id === styleId) ?? null, [cat, styleId]);
  useEffect(() => {
    if (!style) return;
    setDuree(style.defauts.dureeSec);
    setCouleurs({});
  }, [style]);

  const charger = useCallback(async (id: string) => {
    const j = await (await fetch(`/api/motion-design/productions/${id}`)).json();
    if (j.ok) setVue(j.data);
  }, []);
  useEffect(() => {
    if (!mission) return;
    void charger(mission);
    const t = setInterval(() => void charger(mission), 2500);
    return () => clearInterval(t);
  }, [mission, charger]);

  const soumettre = async () => {
    setEnvoi(true);
    setErreur(null);
    const medias = [...(fond ? [{ type: cat!.medias.find((m) => m.chemin === fond)!.type, chemin: fond }] : []), ...(musique ? [{ type: "musique", chemin: musique }] : [])];
    const parametres = { typeVideo, styleId, directionArtistique: da, couleurs, typographie: typo || null, dureeSec: duree, format, texte, sousTexte, medias, sons };
    const j = await (await fetch("/api/motion-design/productions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief, objectif, parametres }) })).json();
    setEnvoi(false);
    if (!j.ok) return setErreur(j.error);
    setMission(j.data.mission.id);
  };

  const decider = async (v: Validation, choix: string) => {
    try { localStorage.setItem("dotendi-cle-humaine", cle); } catch { /* stockage indisponible */ }
    const r = await fetch(`/api/missions/${mission}/validations/${v.id}/decision`, { method: "POST", headers: { "Content-Type": "application/json", "x-dotendi-cle": cle }, body: JSON.stringify({ choix, commentaire, decideur: "interface Motion Design" }) });
    const j = await r.json();
    if (!j.ok) return setErreur(j.error);
    setCommentaire("");
    await fetch(`/api/motion-design/productions/${mission}/reprendre`, { method: "POST" });
    void charger(mission!);
  };

  if (erreur && !cat) return <div className="p-6 text-red-300">Bibliothèque indisponible : {erreur}</div>;
  if (!cat) return <div className="p-6 text-zinc-400">Chargement de la bibliothèque Motion Design…</div>;
  const longueurOk = !style?.longueurTexte || (() => { const n = style.longueurTexte.unite === "mots" ? texte.trim().split(/\s+/).filter(Boolean).length : texte.replace(/[|\s]/g, "").length; return n >= style.longueurTexte.min && n <= style.longueurTexte.max; })();
  const pret = Boolean(styleId && brief.trim() && objectif.trim() && texte.trim());

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-white">Motion Design</h1>
        <p className="text-sm text-zinc-400">20 styles du pack « Motion Video Director » (licence mono-utilisateur, gabarits non modifiés). Les images de la bibliothèque sont des <strong>démonstrations du pack</strong> ; seule la vidéo du panneau « Production » est une animation <strong>générée par DOTENDI</strong>.</p>
      </header>

      <Section title="1. Choisir un style" hint="Aperçus fournis par le pack (démonstration, pas un rendu DOTENDI).">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {cat.styles.map((s) => (
            <button key={s.id} type="button" onClick={() => setStyleId(s.id)} className={`overflow-hidden rounded-lg border text-left transition ${styleId === s.id ? "border-brand ring-2 ring-brand" : "border-line hover:border-line-strong"}`}>
              <div className="relative aspect-[9/16] bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element -- image locale servie par l'API */}
                <img src={s.preview} alt={`Démonstration du style ${s.nom}`} className="h-full w-full object-cover" loading="lazy" />
                <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300">Démonstration du pack</span>
              </div>
              <div className="p-2">
                <div className="text-sm font-medium text-white">{String(s.numero).padStart(2, "0")} · {s.nom}</div>
                <div className="line-clamp-2 text-xs text-zinc-400">{s.fabrique}</div>
              </div>
            </button>
          ))}
        </div>
        <details className="mt-3 text-sm text-zinc-300">
          <summary className="cursor-pointer">Démonstrations du pack ({cat.demonstrations.length})</summary>
          <ul className="mt-2 space-y-1">{cat.demonstrations.map((d) => <li key={d.id}><a className="text-brand underline" href={d.url} target="_blank" rel="noreferrer">{d.legende}</a> <Badge tone="info">démonstration</Badge></li>)}</ul>
        </details>
      </Section>

      {style ? (
        <Section title={`2. Demande — ${style.nom}`} hint={style.description}>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3">
              <Row label="Brief"><textarea className="min-h-20 w-full rounded-md border border-line-strong bg-night-raised px-2 py-1.5 text-sm text-white" value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Ce que la vidéo doit dire, pour qui, où elle sera publiée" /></Row>
              <Row label="Objectif"><TextInput value={objectif} onChange={setObjectif} placeholder="ex. Faire venir du monde samedi" /></Row>
              <Row label="Type de vidéo"><TextInput value={typeVideo} onChange={setTypeVideo} placeholder="ex. annonce d'événement, intro, accroche" /></Row>
              <Row label="Direction artistique"><TextInput value={da} onChange={setDa} placeholder="ex. nocturne, chaleureux, premium" /></Row>
              <Row label="Texte principal" hint={style.roles.split(";")[0]}><TextInput value={texte} onChange={setTexte} placeholder={style.defauts.texte} /></Row>
              {!longueurOk && texte ? <p className="text-xs text-amber-300">Le pack conseille {style.longueurTexte!.min}-{style.longueurTexte!.max} {style.longueurTexte!.unite} pour ce style.</p> : null}
              <Row label="Texte secondaire"><TextInput value={sousTexte} onChange={setSousTexte} placeholder={style.defauts.sousTexte} /></Row>
            </div>
            <div className="space-y-3">
              <Row label="Couleurs" hint="Non cochée = couleur du style conservée.">
                <div className="space-y-2">
                  {ROLES.filter(([, k]) => style.cles.includes(k)).map(([role, k]) => (
                    <div key={role} className="flex items-center gap-2 text-sm text-zinc-300">
                      <input type="checkbox" checked={role in couleurs} onChange={(e) => setCouleurs((c) => { const n = { ...c }; if (e.target.checked) n[role] = style.defauts.couleurs[k]; else delete n[role]; return n; })} />
                      <span className="w-24">{LIBELLES[role]} ({k})</span>
                      {role in couleurs ? <ColorInput value={couleurs[role]} onChange={(v) => setCouleurs((c) => ({ ...c, [role]: v }))} /> : <span className="flex items-center gap-1 text-xs text-zinc-500"><span className="inline-block h-4 w-4 rounded" style={{ background: style.defauts.couleurs[k] }} />{style.defauts.couleurs[k]} (style)</span>}
                    </div>
                  ))}
                </div>
              </Row>
              <Row label="Typographie" hint={`Le style utilise : ${style.polices.join(", ")}.`}><Select value={typo} onChange={setTypo} options={[{ id: "", label: "Police du style (Inter / système)" }, ...cat.polices.map((p) => ({ id: p, label: p }))]} /></Row>
              <Row label="Durée"><Slider value={duree} min={2} max={30} step={0.5} unit=" s" digits={1} onChange={setDuree} /></Row>
              <Row label="Format"><Select value={format} onChange={setFormat} options={cat.formats.map((f) => ({ id: f.id, label: `${f.id} (${f.largeur}×${f.hauteur})` }))} /></Row>
              <Row label="Fond média (facultatif)" hint="Le style est alors rendu en transparence et superposé."><Select value={fond} onChange={setFond} options={[{ id: "", label: "Aucun (fond du style)" }, ...cat.medias.filter((m) => m.type !== "musique").map((m) => ({ id: m.chemin, label: `${m.type === "video" ? "Vidéo" : "Image"} — ${m.nom}` }))]} /></Row>
              <Row label="Musique (facultatif)"><Select value={musique} onChange={setMusique} options={[{ id: "", label: "Aucune" }, { id: "auto", label: "Automatique (choisie par le cerveau parmi les morceaux utilisables)" }, ...cat.medias.filter((m) => m.type === "musique").map((m) => ({ id: m.chemin, label: `${m.nom} (${m.licence})` }))]} /></Row>
              <Toggle label="Effets sonores choisis par le cerveau" checked={sons} onChange={setSons} hint={`Suggérés pour ce style : ${style.sfxSuggeres.map((s) => s.categorie).join(", ") || "aucun"}. Licence inconnue : livraison bloquée.`} />
              <Button variant="primary" disabled={!pret || envoi} loading={envoi} onClick={() => void soumettre()}>Soumettre à la production</Button>
              {!pret ? <p className="text-xs text-zinc-500">Brief, objectif et texte principal sont obligatoires.</p> : null}
              {erreur ? <p className="text-sm text-red-300">{erreur}</p> : null}
            </div>
          </div>
        </Section>
      ) : null}

      {mission && vue ? (
        <Section title={`3. Production — ${vue.id}`} hint={`Statut : ${vue.statut}${vue.enCours ? " (en cours)" : ""}`}>
          <div className="grid gap-5 lg:grid-cols-[minmax(240px,360px)_minmax(0,1fr)]">
            <div className="space-y-2">
              {vue.video ? (
                <>
                  <Badge tone="ok">Animation générée par DOTENDI</Badge>
                  <video key={vue.video} src={vue.video} controls className="w-full rounded-lg border border-line bg-black" />
                  {vue.rendu ? <p className="text-xs text-zinc-500">{vue.rendu.images} images, rendu en {(vue.rendu.dureeRenduMs / 1000).toFixed(1)} s</p> : null}
                </>
              ) : <p className="text-sm text-zinc-400">Rendu en cours…</p>}
            </div>
            <div className="min-w-0 space-y-4 text-sm">
              <ul className="flex flex-wrap gap-2">{vue.etapes.map((e) => <li key={e.id}><Badge tone={ETAT[e.statut] ?? "info"}>{e.id} : {e.statut}{e.tentatives > 1 ? ` (essai ${e.tentatives})` : ""}</Badge></li>)}</ul>
              {vue.plan ? (
                <details open className="space-y-1">
                  <summary className="cursor-pointer font-medium text-white">Choix du cerveau ({vue.plan.retenus.length} retenus, {vue.plan.ecartes.length} écartés)</summary>
                  <ul className="list-disc pl-5 text-zinc-300">{vue.plan.retenus.map((r, i) => <li key={i}><strong>{r.element}</strong> : {r.valeur} — {r.raison}</li>)}</ul>
                  <ul className="list-disc pl-5 text-zinc-500">{vue.plan.ecartes.map((r, i) => <li key={i}>écarté — {r.element} : {r.raison}</li>)}</ul>
                  {vue.reperesSons.length ? <ul className="list-disc pl-5 text-zinc-300">{vue.reperesSons.map((r, i) => <li key={i}>son {r.categorie} « {r.nom} » à {r.t} s — {r.raison}</li>)}</ul> : null}
                  {vue.plan.avertissements.map((a, i) => <p key={i} className="text-amber-300">{a}</p>)}
                </details>
              ) : null}
              {vue.controle ? (
                <div>
                  <div className="font-medium text-white">Contrôle qualité : {vue.controle.decision}</div>
                  <ul className="mt-1 space-y-0.5">{vue.controle.controles.map((c) => <li key={c.id} className={c.ok ? "text-zinc-300" : "text-red-300"}>{c.ok ? "✓" : "✗"} {c.id} — {c.message}</li>)}</ul>
                  <ul className="mt-1 space-y-0.5 text-amber-300">{vue.controle.blocagesLivraison.map((b, i) => <li key={i}>Livraison bloquée : {b}</li>)}</ul>
                </div>
              ) : null}
              {vue.validations.map((v) => (
                <div key={v.id} className="space-y-2 rounded-lg border border-amber-400/40 bg-amber-400/5 p-3">
                  <div className="font-medium text-amber-200">Validation humaine : {v.question}</div>
                  <ul className="list-disc pl-5 text-xs text-zinc-400">{v.elements.map((x, i) => <li key={i}>{x}</li>)}</ul>
                  <Row label="Clé humaine" hint="Fichier workspace/missions/.cles.json (champ « humain ») ; jamais donnée à n8n."><input type="password" className="w-full rounded-md border border-line-strong bg-night-raised px-2 py-1.5 text-sm text-white" value={cle} onChange={(e) => setCle(e.target.value)} /></Row>
                  <Row label="Commentaire" hint="Obligatoire pour « corriger »."><TextInput value={commentaire} onChange={setCommentaire} /></Row>
                  <div className="flex flex-wrap gap-2">{v.options.map((o) => <Button key={o} variant={o === "abandonner" ? "danger" : "secondary"} disabled={!cle} onClick={() => void decider(v, o)}>{o.replace(/_/g, " ")}</Button>)}</div>
                </div>
              ))}
              {vue.decisions.map((d, i) => <p key={i} className="text-xs text-zinc-500">Décision humaine — {d.type} : {d.choix} ({d.decideur}){d.commentaire ? ` « ${d.commentaire} »` : ""}</p>)}
              {vue.archivee ? <Badge tone="info">Mission clôturée et archivée</Badge> : null}
              {erreur ? <p className="text-red-300">{erreur}</p> : null}
            </div>
          </div>
        </Section>
      ) : null}
    </div>
  );
};
