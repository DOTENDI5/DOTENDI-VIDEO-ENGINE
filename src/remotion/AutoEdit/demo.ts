import { buildEditPlan } from "../../editor/plan.ts";
import { defaultSettings } from "../../editor/presets.ts";
import { BUILTIN_SFX } from "../../editor/sfx.ts";
import type { AutoEditProps } from "./AutoEdit.tsx";

/**
 * Plan de démonstration pour Remotion Studio (aucune coupe, aucune transcription) :
 * permet d'ouvrir la composition sans passer par l'interface. Les vrais plans viennent du serveur.
 */
export const demoAutoEditProps = (): AutoEditProps => ({
  plan: buildEditPlan({
    settings: { ...defaultSettings(), silence: { ...defaultSettings().silence, enabled: false } },
    source: { kind: "builtin", path: "video-source.mp4" },
    info: { durationSec: 30.6, width: 1080, height: 1920, fps: 30, videoCodec: "h264", hasAudio: true, audioCodec: "aac", sampleRate: 44100, channels: 2, sizeBytes: 0, formatName: "mp4", rotation: 0 },
    silences: [],
    transcript: null,
    sfxLibrary: BUILTIN_SFX,
  }),
  media: { project: "", builtin: "" },
});
