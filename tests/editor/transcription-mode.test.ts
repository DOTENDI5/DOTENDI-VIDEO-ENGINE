import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { type TranscriptionRequest, audioContextFor, estimateWhisperSpeed, pushWhisperSpeed, isTranscriptCacheHit, pickWhisperModel, whisperArgs, whisperThreads } from "../../src/editor/transcription-mode.ts";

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

describe("fenêtre d'encodage réduite (-ac), d'après les mesures du 13/10/2026", () => {
  it("dimensionnée à l'audio avec 10 % de marge, jamais sous 768 (448 dégradait le texte)", () => {
    assert.equal(audioContextFor(8), 768); // 62 s → 27 s, texte identique
    assert.equal(audioContextFor(16), 896); // 69 s → 39 s, texte identique
    assert.equal(audioContextFor(24.8), 1408);
    assert.equal(audioContextFor(1), 768);
  });
  it("aucune réduction au-delà d'une fenêtre de 30 s (le réglage s'appliquerait à chaque fenêtre et couperait l'audio)", () => {
    assert.equal(audioContextFor(27.5), null);
    assert.equal(audioContextFor(45), null);
    assert.equal(audioContextFor(0), null);
    assert.equal(audioContextFor(Number.NaN), null);
  });
  it("ajoutée aux arguments seulement quand elle s'applique", () => {
    const base = { mode: "rapide" as const, modelPath: "m.bin", wav: "a.wav", outBase: "o", language: "fr", threads: 2, prompt: "" };
    const short = whisperArgs({ ...base, audioSec: 8 });
    assert.equal(short[short.indexOf("-ac") + 1], "768");
    assert.ok(!whisperArgs({ ...base, audioSec: 60 }).includes("-ac"));
    assert.ok(!whisperArgs(base).includes("-ac"));
  });
});

describe("estimation de la durée de transcription", () => {
  it("sans mesure : valeurs mesurées au repos sur ce PC", () => {
    assert.equal(estimateWhisperSpeed(undefined, "rapide"), 2.3);
    assert.equal(estimateWhisperSpeed([], "precis"), 4);
  });
  it("médiane : une transcription ralentie par un autre programme ne fausse pas l'estimation", () => {
    // Cas réel : 2,6 s/s au repos, 25,7 s/s pendant un rendu en parallèle.
    assert.equal(estimateWhisperSpeed([2.6, 25.7, 2.5], "rapide"), 2.6);
    assert.equal(estimateWhisperSpeed([2.4, 2.8], "rapide"), 2.6);
  });
  it("historique borné aux 5 dernières mesures, valeurs aberrantes ignorées", () => {
    let h: number[] = [];
    for (const r of [1, 2, 3, 4, 5, 6, Number.NaN, -1, 500]) h = pushWhisperSpeed(h, r);
    assert.deepEqual(h, [2, 3, 4, 5, 6]);
  });
});

describe("Rapide : medium q8_0 sur les vidéos complètes, q5_0 sur l'audio très court (mesures du 13/10/2026)", () => {
  const all = ["ggml-medium.bin", "ggml-medium-q5_0.bin", "ggml-medium-q8_0.bin"];
  it("q8_0 dès 10 s d'audio (15 à 30 % plus rapide, qualité comparable sur 4 vidéos complètes)", () => {
    assert.equal(pickWhisperModel("rapide", all, 24.8), "ggml-medium-q8_0.bin");
    assert.equal(pickWhisperModel("rapide", all, 10), "ggml-medium-q8_0.bin");
  });
  it("q5_0 sous 10 s : q8_0 bouclait sur un extrait de 8 s (63 s au lieu de 28, 6 erreurs au lieu de 3)", () => {
    assert.equal(pickWhisperModel("rapide", all, 8), "ggml-medium-q5_0.bin");
  });
  it("durée inconnue : q5_0, le choix éprouvé", () => {
    assert.equal(pickWhisperModel("rapide", all), "ggml-medium-q5_0.bin");
  });
  it("q8_0 absent : q5_0 ; q5_0 absent mais audio court : q8_0 plutôt que le medium complet", () => {
    assert.equal(pickWhisperModel("rapide", ["ggml-medium.bin", "ggml-medium-q5_0.bin"], 24.8), "ggml-medium-q5_0.bin");
    assert.equal(pickWhisperModel("rapide", ["ggml-medium.bin", "ggml-medium-q8_0.bin"], 8), "ggml-medium-q8_0.bin");
  });
  it("Précis ne change pas : medium complet", () => {
    assert.equal(pickWhisperModel("precis", all, 24.8), "ggml-medium.bin");
  });
});
