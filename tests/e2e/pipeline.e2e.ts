// Test de bout en bout du pipeline, sans interface : import → silences → transcription → rendu → vérification.
// Utilise un dossier de travail dont le chemin contient des ESPACES et des ACCENTS.
// Lancement : npm run test:e2e   (option : --sans-transcription pour réutiliser la fixture Whisper)
import { strict as assert } from "node:assert";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const TEST_WS = path.join(ROOT, "workspace", "tests e2e", "Dossier d'essai é à");
process.env.DOTENDI_ROOT = ROOT;
process.env.DOTENDI_WORKSPACE = TEST_WS;

const { startJob, getJob, cancelJob } = await import("../../src/server/jobs.ts");
const { createProject, loadProject, newProjectFile, saveProject, writeTranscript, readTranscript, readFace } = await import("../../src/server/projects.ts");
const { probeMedia } = await import("../../src/server/media.ts");
const { runSilenceDetection, runTranscription, runRender, planForProject, runFaceDetection } = await import("../../src/server/pipeline.ts");
const { parseWhisperJson, sanitizeWords } = await import("../../src/editor/transcript.ts");
const { proposeScenes } = await import("../../src/editor/scene-proposals.ts");
const { checkTools } = await import("../../src/server/tools.ts");
const { SILENCE_MODES } = await import("../../src/editor/silence.ts");

const skipWhisper = process.argv.includes("--sans-transcription");
const t0 = Date.now();
const step = (m: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${m}`);

const waitJob = async (id: string) => {
  let last = "";
  for (;;) {
    const j = getJob(id)!;
    const line = `${j.kind} ${j.status} ${(j.progress * 100).toFixed(0)}% ${j.message}`;
    if (line !== last) {
      step(line);
      last = line;
    }
    if (j.status === "erreur") console.error(`ÉCHEC ${j.kind} : ${j.error}`);
    if (j.status === "termine" || j.status === "erreur" || j.status === "annule") return j;
    await new Promise((r) => setTimeout(r, 1000));
  }
};

await rm(path.join(ROOT, "workspace", "tests e2e"), { recursive: true, force: true });
await mkdir(TEST_WS, { recursive: true });

const tools = await checkTools(true);
step(`outils : ffmpeg ${tools.ffmpeg.ok}, whisper ${tools.whisper.ok}, modèle ${tools.whisperModel.ok}, libx264 ${tools.encoders.libx264}`);
assert.ok(tools.ffmpeg.ok && tools.ffprobe.ok, "FFmpeg requis");

// 1. Import (copie en flux, la source n'est pas modifiée)
const sourcePath = path.join(ROOT, "public", "video-source.mp4");
const sourceSize = readFileSync(sourcePath).length;
const body = Readable.toWeb(createReadStream(sourcePath)) as ReadableStream<Uint8Array>;
const created = await createProject("Vidéo d'essai été.mp4", body);
const info = await probeMedia(path.join(created.dir, created.sourceFile));
await saveProject(newProjectFile(created.id, created.sourceFile, "Vidéo d'essai été.mp4", info));
step(`projet ${created.id} : ${info.width}×${info.height}, ${info.durationSec.toFixed(2)} s, ${info.fps} i/s, audio ${info.hasAudio}`);
assert.equal(readFileSync(sourcePath).length, sourceSize, "la source ne doit pas changer");

// 2. Silences
const sj = await waitJob(startJob(created.id, "silences", false, (ctx) => runSilenceDetection(created.id, ctx)).id);
assert.equal(sj.status, "termine", sj.error ?? "");

// 3. Transcription
if (skipWhisper) {
  const fixture = parseWhisperJson(JSON.parse(readFileSync(path.join(ROOT, "tests", "fixtures", "whisper-words-12s.json"), "utf8")));
  await writeTranscript(created.id, fixture);
  step("transcription : fixture réelle de 12 s réutilisée");
} else {
  const tj = await waitJob(startJob(created.id, "transcription", true, (ctx) => runTranscription(created.id, ctx, { prompt: "DOTENDI" })).id);
  assert.equal(tj.status, "termine", tj.error ?? "");
}
const transcript = (await readTranscript(created.id))!;
step(`transcription : ${transcript.words.length} mots — « ${transcript.words.slice(0, 14).map((w) => w.text).join(" ")} … »`);

// 3 bis. Détection du visage : d'abord annulée en cours de route (rien ne doit être écrit), puis complète.
if (!tools.faceModel.ok) throw new Error(`détection du visage impossible : ${tools.faceModel.message}`);
const cancelled = startJob(created.id, "visage", true, (ctx) => runFaceDetection(created.id, ctx));
for (let i = 0; i < 600 && getJob(cancelled.id)!.progress === 0 && getJob(cancelled.id)!.status !== "erreur"; i++) await new Promise((r) => setTimeout(r, 50));
cancelJob(cancelled.id);
const fc = await waitJob(cancelled.id);
assert.equal(fc.status, "annule", fc.error ?? "");
assert.equal(await readFace(created.id), null, "une analyse annulée n'écrit pas face.json");
assert.ok(!(await loadProject(created.id)).faceRun, "une analyse annulée n'enregistre pas faceRun");
const faceStarted = Date.now();
const fj = await waitJob(startJob(created.id, "visage", true, (ctx) => runFaceDetection(created.id, ctx)).id);
assert.equal(fj.status, "termine", fj.error ?? "");
const faceSec = (Date.now() - faceStarted) / 1000;
const faceRun = (await loadProject(created.id)).faceRun!;
const face = (await readFace(created.id))!;
step(`visage : ${faceRun.found}/${faceRun.frames} images, ${faceSec.toFixed(1)} s de calcul (${((faceSec / info.durationSec) * 60).toFixed(0)} s par minute de vidéo)`);
assert.ok(faceRun.found / faceRun.frames > 0.5, "visage trouvé sur plus de la moitié des images");
for (const s of face.samples) if (!("lost" in s)) for (const v of [s.x, s.y, s.h]) assert.ok(v >= 0 && v <= 1, `coordonnée hors de [0, 1] : ${v}`);

// 4. Plan
const proj = await loadProject(created.id);
proj.settings.zoom = { ...proj.settings.zoom, enabled: true, followFace: true, faceMode: "auto" };
// Mode dynamique : cette vidéo a un débit rapide, le mode prudent n'y trouve aucun silence ≥ 0,7 s.
proj.settings.silence = { ...proj.settings.silence, mode: "dynamique", ...SILENCE_MODES.dynamique };
proj.settings.captions.keywords = ["entreprise", "digital", "communication"];
proj.settings.music = { ...proj.settings.music, enabled: false };
await saveProject(proj);
// Le seuil a changé : on relance la détection avec le nouveau seuil.
const sj2 = await waitJob(startJob(created.id, "silences", false, (ctx) => runSilenceDetection(created.id, ctx)).id);
assert.equal(sj2.status, "termine", sj2.error ?? "");
const plan = await planForProject(proj);
step(`plan : ${plan.timeline.segments.length} segments, ${(plan.durationInFrames / plan.fps).toFixed(2)} s (source ${info.durationSec.toFixed(2)} s), ${plan.captions.pages.length} pages de sous-titres, ${plan.zooms.length} zooms, ${plan.sfx.length} SFX`);
for (const w of plan.warnings) step(`  avertissement : ${w}`);
assert.ok(plan.durationInFrames < Math.round(info.durationSec * plan.fps), "les silences doivent raccourcir la vidéo");
assert.equal(plan.face?.source, "auto", "en mode Automatique, le plan suit le visage détecté");

// 4 bis. Scènes graphiques : propositions réelles acceptées, plus une scène de chaque style principal.
const proposals = proposeScenes(sanitizeWords(transcript.words), plan.timeline, []);
step(`scènes proposées : ${proposals.map((p) => `${p.visual} « ${p.scene?.title ?? p.sentence} » ${p.edit.start.toFixed(2)}-${p.edit.end.toFixed(2)}`).join(" | ") || "aucune"}`);
const withScenes = await loadProject(created.id);
// Une carte créée à la main, comme un utilisateur, sur des mots réels de la fin, avec un dégradé explicite :
// elle est TOUJOURS ajoutée. Avant le 25/10 elle ne l'était que si aucune proposition n'existait ; or les
// propositions dépendent de la transcription (le 25/10 : un seul bandeau « nom », fond uni par construction),
// et la vérification du dégradé échouait sans défaut du moteur.
const ws = sanitizeWords(transcript.words);
const manual = { id: "e2e-carte", proposalId: null, layout: "carte" as const, preset: null, title: "DOTENDI", subtitle: "Communication digitale", items: [], media: null, fromWordId: ws[ws.length - 12].id, toWordId: ws[ws.length - 6].id, keepFace: false, palette: null, enter: "montee" as const, exit: "fondu" as const, gradient: "mint-eclipse", grid: null };
withScenes.settings.graphics = { ...withScenes.settings.graphics, enabled: true, preset: "premiumSombre", scenes: [...proposals.flatMap((p) => (p.scene ? [p.scene] : [])), manual] };
await saveProject(withScenes);
const scenePlan = await planForProject(withScenes);
step(`scènes placées : ${scenePlan.scenes.map((s) => `${s.id} ${s.layout}/${s.style.preset}/${s.grid}/${s.background.kind} ${s.start.toFixed(2)}+${s.duration.toFixed(2)}`).join(" | ")}`);
for (const w of scenePlan.warnings.filter((x) => /[Ss]cène/.test(x))) step(`  avertissement scène : ${w}`);
const card = scenePlan.scenes.find((s) => s.id === "e2e-carte");
assert.ok(card, "la carte avec dégradé est placée (ni retirée ni recouverte)");
assert.ok(card.background.kind === "degrade" && card.background.id === "mint-eclipse", "le dégradé est bien dans le plan exporté");
// Les bandeaux « nom » gardent un fond uni : le dégradé n'est pas imposé à toutes les scènes.
for (const s of scenePlan.scenes) if (s.layout === "nom") assert.equal(s.background.kind, "uni", "un bandeau de nom reste uni");
assert.ok(scenePlan.scenes.length > 0, "au moins une scène placée");
assert.equal(scenePlan.durationInFrames, plan.durationInFrames, "les scènes ne changent pas la durée du montage");
assert.deepEqual(scenePlan.voiceIntervals, plan.voiceIntervals, "la voix n'est pas modifiée par les scènes");

// 5. Rendu final + vérification
const rj = await waitJob(startJob(created.id, "rendu-final", true, (ctx) => runRender(created.id, "final", ctx)).id);
assert.equal(rj.status, "termine", rj.error ?? "");
const res = rj.result as { file: string; check: { ok: boolean; problems: string[]; durationSec: number; videoDurationSec: number; audioDurationSec: number }; loudness: unknown };
step(`export : ${res.file}`);
step(`vérification : ${JSON.stringify(res.check)}`);
step(`sonie : ${JSON.stringify(res.loudness)}`);
assert.ok(existsSync(res.file));
assert.ok(res.check.ok, res.check.problems.join(" ; "));
step("OK — pipeline complet validé");
