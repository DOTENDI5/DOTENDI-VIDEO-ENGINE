// Bibliothèque CONTRÔLÉE d'émojis pour les sous-titres : une liste fermée, associée à des mots de sens. Un émoji hors
// liste est refusé (validate.ts) ; un mot sans association n'en reçoit pas. Rendu : police couleur du système
// (Segoe UI Emoji sous Windows), vérifié à l'export ; si le glyphe ne s'affiche pas, l'émoji est omis (repli).
import { normalizeWord } from "./math.ts";
import type { CaptionEmojiSettings, CaptionPage } from "./types.ts";

export type EmojiEntry = { emoji: string; label: string; words: string[]; prefixes: string[] };

/** Mots comparés sans accents ni casse (normalizeWord) ; `prefixes` couvre les formes fléchies. */
export const EMOJI_LIBRARY: EmojiEntry[] = [
  { emoji: "💡", label: "idée", words: ["idee", "idees", "astuce", "astuces", "conseil", "conseils", "solution", "solutions"], prefixes: [] },
  { emoji: "🎯", label: "objectif", words: ["objectif", "objectifs", "cible", "cibles", "but"], prefixes: ["cibl"] },
  { emoji: "📈", label: "croissance", words: ["croissance", "progression", "ventes", "resultat", "resultats"], prefixes: ["augment", "progress"] },
  { emoji: "💰", label: "argent", words: ["argent", "prix", "budget", "rentable", "benefice", "benefices"], prefixes: ["rentabilis", "gagn"] },
  { emoji: "⏱️", label: "temps", words: ["temps", "seconde", "secondes", "minute", "minutes", "rapide", "rapidement", "vite"], prefixes: [] },
  { emoji: "📱", label: "téléphone", words: ["telephone", "smartphone", "mobile", "whatsapp", "appel", "appelez"], prefixes: [] },
  { emoji: "💬", label: "message", words: ["message", "messages", "repondre", "reponse", "reponses", "question", "questions", "commentaire", "commentaires"], prefixes: [] },
  { emoji: "🤝", label: "client", words: ["client", "clients", "clientele", "confiance", "partenaire", "partenaires", "partenariat"], prefixes: [] },
  { emoji: "👥", label: "équipe", words: ["equipe", "equipes", "employe", "employes", "collaborateur", "collaborateurs"], prefixes: [] },
  { emoji: "🛍️", label: "produit", words: ["produit", "produits", "boutique", "achat", "achats", "acheter", "commande", "commander"], prefixes: [] },
  { emoji: "📍", label: "lieu", words: ["adresse", "emplacement", "local", "locaux", "lieu", "localisation"], prefixes: [] },
  { emoji: "🎬", label: "vidéo", words: ["video", "videos", "film", "tournage", "montage"], prefixes: [] },
  { emoji: "📸", label: "photo", words: ["photo", "photos", "image", "images"], prefixes: [] },
  { emoji: "⚠️", label: "attention", words: ["attention", "probleme", "problemes", "erreur", "erreurs", "risque", "risques", "danger"], prefixes: [] },
  { emoji: "✅", label: "validé", words: ["valide", "reussi", "garanti", "simple", "facile"], prefixes: [] },
  { emoji: "❌", label: "non", words: ["jamais", "interdit", "faux", "rien"], prefixes: [] },
  { emoji: "⭐", label: "qualité", words: ["qualite", "avis", "meilleur", "meilleurs", "meilleure"], prefixes: [] },
  { emoji: "🏆", label: "succès", words: ["succes", "reussite", "victoire", "gagnant"], prefixes: [] },
  { emoji: "🔑", label: "clé", words: ["cle", "cles", "secret", "secrets"], prefixes: [] },
  { emoji: "📊", label: "données", words: ["statistique", "statistiques", "donnees", "chiffres", "audit", "analyse"], prefixes: ["analys"] },
  { emoji: "🧠", label: "stratégie", words: ["strategie", "strategies", "intelligent", "intelligence"], prefixes: [] },
  { emoji: "🎁", label: "offre", words: ["offre", "offres", "cadeau", "promotion", "gratuit", "gratuite"], prefixes: [] },
  { emoji: "📅", label: "rendez-vous", words: ["rendezvous", "date", "calendrier", "planning"], prefixes: [] },
  { emoji: "💼", label: "entreprise", words: ["entreprise", "entreprises", "business", "professionnel", "professionnels", "marque"], prefixes: [] },
  { emoji: "✨", label: "nouveau", words: ["nouveau", "nouvelle", "nouveaux", "nouvelles", "nouveaute"], prefixes: [] },
  { emoji: "👉", label: "action", words: ["contactez", "cliquez", "abonnez", "decouvrez", "ecrivez"], prefixes: [] },
];

const LIBRARY_SET = new Set(EMOJI_LIBRARY.map((e) => e.emoji));
export const isLibraryEmoji = (e: string) => LIBRARY_SET.has(e);

/** Émoji associé à un mot : association du projet d'abord, puis bibliothèque ; null si aucune. */
export const emojiForWord = (text: string, projectMap: Record<string, string> = {}): string | null => {
  const n = normalizeWord(text).replace(/'/g, "");
  if (!n) return null;
  for (const [k, v] of Object.entries(projectMap)) if (normalizeWord(k).replace(/'/g, "") === n && isLibraryEmoji(v)) return v;
  const hit = EMOJI_LIBRARY.find((e) => e.words.includes(n) || e.prefixes.some((p) => n.startsWith(p)));
  return hit?.emoji ?? null;
};

/**
 * Place des émojis avec modération : seulement sur un mot mis en évidence (le sens du discours), au plus
 * `maxPerMinute` sur toute fenêtre de 60 s, à `minGapSec` d'écart, jamais deux fois le même à la suite.
 * Renvoie des pages copiées (les pages d'origine ne sont pas modifiées) et le nombre d'émojis placés.
 */
export const assignEmojis = (pages: CaptionPage[], s: CaptionEmojiSettings): { pages: CaptionPage[]; placed: number } => {
  if (!s.enabled || s.maxPerMinute <= 0) return { pages, placed: 0 };
  const times: number[] = [];
  let last: string | null = null;
  const out = pages.map((p) => {
    const words = p.words.map((w) => ({ ...w }));
    const i = words.findIndex((w) => w.emphasis && emojiForWord(w.text, s.map));
    if (i >= 0) {
      const t = words[i].start;
      const e = emojiForWord(words[i].text, s.map)!;
      const recent = times.filter((x) => x > t - 60).length;
      const gapOk = !times.length || t - times[times.length - 1] >= s.minGapSec;
      if (gapOk && recent < s.maxPerMinute && e !== last) {
        words[i].emoji = e;
        times.push(t);
        last = e;
      }
    }
    return { ...p, words };
  });
  return { pages: out, placed: times.length };
};
