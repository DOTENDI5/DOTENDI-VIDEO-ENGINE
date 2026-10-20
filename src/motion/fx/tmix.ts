// Flou de mouvement par sous-images : la composition est rendue à `subframes` × la cadence finale, puis FFmpeg
// fait la moyenne de chaque groupe de sous-images (tmix) et garde une image sur `subframes`. L'audio (PCM du rendu
// brut) est encodé en AAC par FFmpeg, qui signale le préambule de l'encodeur : pas de retard du son.

/** Arguments FFmpeg (pur, testé) : groupe [k·s, k·s + s − 1] → image finale k (obturateur ouvert vers l'avant). */
export const tmixArgs = (input: string, output: string, subframes: number, fps: number, crf = 20, preset = "medium", audioBitrate = "192k") => {
  if (!Number.isInteger(subframes) || subframes < 2 || subframes > 8) throw new Error(`Nombre de sous-images non pris en charge : ${subframes} (2 à 8).`);
  // Poids égaux par défaut (tmix répète le dernier poids). Virgules échappées : arguments passés sans shell.
  const vf = `tmix=frames=${subframes},select=eq(mod(n\\,${subframes})\\,${subframes - 1}),setpts=N/(${fps}*TB)`;
  return ["-hide_banner", "-y", "-i", input, "-vf", vf, "-r", String(fps), "-c:v", "libx264", "-crf", String(crf), "-preset", preset, "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-ar", "48000", "-c:a", "aac", "-b:a", audioBitrate, "-movflags", "+faststart", output];
};
