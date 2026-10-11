import type { FontInfo } from "./types.ts";

/** Caractères indispensables à un sous-titre français (accents, ligatures, guillemets, apostrophe typographique, €). */
export const FRENCH_TEST_CHARS = "éèêëàâäîïôöùûüçœæÉÈÊÀÂÎÔÙÛÇŒÆ«»’€";

/**
 * Lecture minimale d'un fichier TrueType / OpenType (tables head, name, OS/2, maxp, cmap).
 * Aucune dépendance. Les collections (.ttc) sont lues sur leur première police.
 * Les fichiers WOFF/WOFF2 (compressés) ne sont pas pris en charge.
 */
export const parseFont = (bytes: Uint8Array): FontInfo => {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let base = 0;
  const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (tag === "wOFF" || tag === "wOF2") throw new Error("Format WOFF/WOFF2 non pris en charge pour l'analyse (utiliser .ttf ou .otf).");
  if (tag === "ttcf") base = dv.getUint32(12);
  const version = dv.getUint32(base);
  if (version !== 0x00010000 && version !== 0x4f54544f && version !== 0x74727565) throw new Error("Fichier de police illisible (signature sfnt absente).");
  const numTables = dv.getUint16(base + 4);
  const tables = new Map<string, { offset: number; length: number }>();
  for (let i = 0; i < numTables; i++) {
    const rec = base + 12 + i * 16;
    const t = String.fromCharCode(bytes[rec], bytes[rec + 1], bytes[rec + 2], bytes[rec + 3]);
    tables.set(t, { offset: dv.getUint32(rec + 8), length: dv.getUint32(rec + 12) });
  }

  const head = tables.get("head");
  const unitsPerEm = head ? dv.getUint16(head.offset + 18) : null;

  // ---- name : priorité aux noms Windows Unicode (plateforme 3), anglais US puis toute langue.
  const names = new Map<number, string>();
  const nameT = tables.get("name");
  if (nameT) {
    const count = dv.getUint16(nameT.offset + 2);
    const strOff = nameT.offset + dv.getUint16(nameT.offset + 4);
    const candidates: { id: number; lang: number; text: string }[] = [];
    for (let i = 0; i < count; i++) {
      const r = nameT.offset + 6 + i * 12;
      const platform = dv.getUint16(r);
      const lang = dv.getUint16(r + 4);
      const id = dv.getUint16(r + 6);
      const len = dv.getUint16(r + 8);
      const off = dv.getUint16(r + 10);
      if (platform !== 3 || ![1, 2, 4, 16, 17].includes(id)) continue;
      let text = "";
      for (let k = 0; k + 1 < len; k += 2) text += String.fromCharCode(dv.getUint16(strOff + off + k));
      candidates.push({ id, lang, text });
    }
    for (const c of candidates.sort((a, b) => (a.lang === 0x409 ? -1 : 0) - (b.lang === 0x409 ? -1 : 0))) if (!names.has(c.id)) names.set(c.id, c.text);
  }

  // ---- OS/2
  let weight: number | null = null;
  let italic = false;
  let xHeight: number | null = null;
  let capHeight: number | null = null;
  let avgWidth: number | null = null;
  let serif: boolean | null = null;
  const os2 = tables.get("OS/2");
  if (os2) {
    const v = dv.getUint16(os2.offset);
    avgWidth = dv.getInt16(os2.offset + 2);
    // PANOSE (octets 32..41) : famille 2 = texte latin ; style d'empattement 2..10 = avec, 11..13 = sans.
    const familyType = bytes[os2.offset + 32];
    const serifStyle = bytes[os2.offset + 33];
    if (familyType === 2 && serifStyle >= 2 && serifStyle <= 13) serif = serifStyle <= 10;
    weight = dv.getUint16(os2.offset + 4);
    italic = (dv.getUint16(os2.offset + 62) & 1) === 1;
    if (v >= 2 && os2.length >= 90) {
      xHeight = dv.getInt16(os2.offset + 86);
      capHeight = dv.getInt16(os2.offset + 88);
    }
  }
  const maxp = tables.get("maxp");
  const glyphCount = maxp ? dv.getUint16(maxp.offset + 4) : null;

  // ---- cmap : formats 4 (BMP) et 12 (complet), sous-table Windows Unicode.
  const covered = new Set<number>();
  const cmap = tables.get("cmap");
  const wanted = [...FRENCH_TEST_CHARS].map((c) => c.codePointAt(0)!);
  if (cmap) {
    const n = dv.getUint16(cmap.offset + 2);
    const subs: { platform: number; enc: number; off: number }[] = [];
    for (let i = 0; i < n; i++) {
      const r = cmap.offset + 4 + i * 8;
      subs.push({ platform: dv.getUint16(r), enc: dv.getUint16(r + 2), off: cmap.offset + dv.getUint32(r + 4) });
    }
    const pick = subs.find((s) => s.platform === 3 && s.enc === 10) ?? subs.find((s) => s.platform === 3 && s.enc === 1) ?? subs.find((s) => s.platform === 0);
    if (pick) {
      const format = dv.getUint16(pick.off);
      if (format === 4) {
        const segX2 = dv.getUint16(pick.off + 6);
        const ends = pick.off + 14;
        const starts = ends + segX2 + 2;
        const deltas = starts + segX2;
        const rangeOffs = deltas + segX2;
        for (const cp of wanted) {
          for (let s = 0; s < segX2 / 2; s++) {
            const end = dv.getUint16(ends + s * 2);
            if (cp > end) continue;
            const start = dv.getUint16(starts + s * 2);
            if (cp < start) break;
            const delta = dv.getInt16(deltas + s * 2);
            const ro = dv.getUint16(rangeOffs + s * 2);
            let glyph: number;
            if (ro === 0) glyph = (cp + delta) & 0xffff;
            else {
              const gAddr = rangeOffs + s * 2 + ro + (cp - start) * 2;
              glyph = dv.getUint16(gAddr);
              if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
            }
            if (glyph !== 0) covered.add(cp);
            break;
          }
        }
      } else if (format === 12) {
        const groups = dv.getUint32(pick.off + 12);
        for (let g = 0; g < groups; g++) {
          const r = pick.off + 16 + g * 12;
          const s = dv.getUint32(r);
          const e = dv.getUint32(r + 4);
          for (const cp of wanted) if (cp >= s && cp <= e) covered.add(cp);
        }
      }
    }
  }
  const ratio = (x: number | null) => (x !== null && unitsPerEm ? Math.round((x / unitsPerEm) * 1000) / 1000 : null);
  return {
    family: names.get(16) ?? names.get(1) ?? null,
    subfamily: names.get(17) ?? names.get(2) ?? null,
    fullName: names.get(4) ?? null,
    weight,
    italic,
    serif,
    unitsPerEm,
    xHeightRatio: ratio(xHeight),
    capHeightRatio: ratio(capHeight),
    avgWidthRatio: ratio(avgWidth),
    missingFrenchChars: cmap ? [...FRENCH_TEST_CHARS].filter((c) => !covered.has(c.codePointAt(0)!)) : [...FRENCH_TEST_CHARS],
    glyphCount,
  };
};

/**
 * Score de lisibilité mobile (0..100), heuristique documentée — pas une mesure perceptive :
 * hauteur d'x élevée (+), graisse moyenne à forte (+), chasse trop étroite ou trop large (−),
 * caractères français manquants (forte pénalité).
 */
export const mobileLegibility = (f: FontInfo): { score: number; reasons: string[] } => {
  const reasons: string[] = [];
  let score = 50;
  if (f.xHeightRatio !== null) {
    const pts = Math.round((f.xHeightRatio - 0.45) * 200);
    score += Math.max(-20, Math.min(20, pts));
    reasons.push(`hauteur d'x ${f.xHeightRatio} em (${f.xHeightRatio >= 0.5 ? "grande, lisible en petit" : "moyenne"})`);
  } else reasons.push("hauteur d'x non renseignée dans la police");
  if (f.weight !== null) {
    if (f.weight >= 600) {
      score += 15;
      reasons.push(`graisse ${f.weight} (épaisse, bon contraste sur vidéo)`);
    } else if (f.weight < 400) {
      score -= 15;
      reasons.push(`graisse ${f.weight} (fine, fragile sur fond chargé)`);
    } else reasons.push(`graisse ${f.weight}`);
  }
  if (f.avgWidthRatio !== null) {
    if (f.avgWidthRatio < 0.42) {
      score -= 5;
      reasons.push("chasse étroite : mots longs compacts, mais lettres serrées");
    } else if (f.avgWidthRatio > 0.62) {
      score -= 10;
      reasons.push("chasse large : les mots longs français débordent vite");
    } else reasons.push("chasse équilibrée");
  }
  if (f.missingFrenchChars.length) {
    score -= 40;
    reasons.push(`caractères français absents : ${f.missingFrenchChars.join(" ")}`);
  } else reasons.push("tous les caractères français testés sont présents");
  return { score: Math.max(0, Math.min(100, score)), reasons };
};
