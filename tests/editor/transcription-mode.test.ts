import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type TranscriptionRequest, isTranscriptCacheHit, pickWhisperModel, whisperArgs, whisperThreads } from "../../src/editor/transcription-mode.ts";

const req = (patch: Partial<TranscriptionRequest> = {}): TranscriptionRequest => ({ mode: "precis", model: "ggml-medium.bin", language: "fr", prompt: "DOTENDI", sourceFile: "source.mp4", ...patch });

describe("modes de transcription", () => {
  it("Précis : recherche en faisceau de 5 (réglage historique)", () => {
    const a = whisperArgs({ mode: "precis", modelPath: "m.bin", wav: "a.wav", outBase: "o", language: "fr", threads: 4, prompt: "" });
    assert.deepEqual(a.slice(a.indexOf("-bs"), a.indexOf("-bs") + 4), ["-bs", "5", "-bo", "5"]);
  });
  it("Rapide : décodage glouton (-bs 1 -bo 1)", () => {
    const a = whisperArgs({ mode: "rapide", modelPath: "m.bin", wav: "a.wav", outBase: "o", language: "fr", threads: 4, prompt: "" });
    assert.deepEqual(a.slice(a.indexOf("-bs"), a.indexOf("-bs") + 4), ["-bs", "1", "-bo", "1"]);
  });
  it("garde les horodatages au mot et la sortie JSON dans les deux modes", () => {
    for (const mode of ["rapide", "precis"] as const) {
      const a = whisperArgs({ mode, modelPath: "m.bin", wav: "a.wav", outBase: "o", language: "fr", threads: 4, prompt: "X" });
      for (const flag of ["-ml", "-sow", "-oj", "-pp"]) assert.ok(a.includes(flag), `${mode} : ${flag} manquant`);
      assert.equal(a[a.indexOf("--prompt") + 1], "X");
    }
  });
  it("Rapide préfère le modèle compressé q5_0 s'il est installé", () => {
    assert.equal(pickWhisperModel("rapide", ["ggml-medium.bin", "ggml-medium-q5_0.bin"]), "ggml-medium-q5_0.bin");
  });
  it("Rapide sans modèle compressé : medium en décodage glouton", () => {
    assert.equal(pickWhisperModel("rapide", ["ggml-medium.bin"]), "ggml-medium.bin");
  });
  it("Précis utilise toujours le modèle medium complet", () => {
    assert.equal(pickWhisperModel("precis", ["ggml-medium-q5_0.bin", "ggml-medium.bin"]), "ggml-medium.bin");
  });
  it("aucun modèle installé → null", () => {
    assert.equal(pickWhisperModel("precis", []), null);
  });
});

describe("cache de transcription", () => {
  it("mêmes source, modèle, mode, langue et amorce → réutilisée", () => {
    assert.equal(isTranscriptCacheHit(req(), req()), true);
  });
  it("aucune transcription précédente → à calculer", () => {
    assert.equal(isTranscriptCacheHit(null, req()), false);
  });
  for (const [k, v] of [["mode", "rapide"], ["model", "ggml-medium-q5_0.bin"], ["language", "en"], ["prompt", "autre"]] as const) {
    it(`${k} différent → à recalculer`, () => {
      assert.equal(isTranscriptCacheHit(req(), req({ [k]: v })), false);
    });
  }
  it("une amorce qui ne diffère que par des espaces ne relance pas", () => {
    assert.equal(isTranscriptCacheHit(req({ prompt: "DOTENDI" }), req({ prompt: "  DOTENDI " })), true);
  });
});

describe("nombre de fils whisper.cpp", () => {
  // Mesuré sur ce PC (i5-7200U, 2 cœurs / 4 fils) : q5 glouton 114 s avec 2 fils contre 149 s avec 4.
  it("utilise les cœurs physiques (moitié des processeurs logiques)", () => {
    assert.equal(whisperThreads(4), 2);
    assert.equal(whisperThreads(8), 4);
  });
  it("au moins 1 fil, au plus 8", () => {
    assert.equal(whisperThreads(1), 1);
    assert.equal(whisperThreads(32), 8);
  });
});

describe("choix du modèle de secours (revue de branche, constat 6)", () => {
  it("n'utilise jamais un modèle anglais seul pour du français", () => {
    assert.equal(pickWhisperModel("precis", ["ggml-base.en.bin"]), null);
    assert.equal(pickWhisperModel("rapide", ["ggml-base.en.bin", "ggml-small.bin"]), "ggml-small.bin");
  });
  it("ignore les modèles de détection de voix (VAD)", () => {
    assert.equal(pickWhisperModel("precis", ["ggml-silero-v5.1.2.bin"]), null);
  });
});
