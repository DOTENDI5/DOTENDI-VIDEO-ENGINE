import type { MediaInfo } from "./types.ts";

/**
 * Vrai si la vidéo source peut être décodée par Chrome pendant le rendu final (<Video> de @remotion/media).
 * Mesuré sur l'extrait 180-329 (H.264 SDR 1080×1920) : 15,5 s au lieu de 37,1 s avec <OffthreadVideo>,
 * images à 45,8 dB et son identique en sonie. Règle prudente : tout ce qui n'a pas été vérifié garde
 * <OffthreadVideo> — le HDR (seul le compositeur convertit les tons), le 10 bits, les autres codecs,
 * les vidéos avec rotation et les anciens projets sans métadonnées de couleur.
 */
export const browserDecodableSource = (info: MediaInfo): boolean =>
  info.videoCodec.toLowerCase() === "h264" &&
  info.rotation === 0 &&
  info.color !== undefined &&
  !info.color.hdr &&
  (info.color.bitDepth ?? 8) <= 8;
