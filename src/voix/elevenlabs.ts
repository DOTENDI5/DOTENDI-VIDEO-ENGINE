// Client ElevenLabs REST côté SERVEUR uniquement. La clé est lue dans la variable d'environnement ELEVENLABS_API_KEY
// (fichier .env.local, ignoré par Git, chargé par Next.js) ; elle n'est jamais renvoyée, journalisée ni incluse dans un
// message d'erreur. Points d'accès vérifiés dans la documentation officielle (03/11/2026) : en-tête `xi-api-key`,
// GET /v1/user/subscription, GET /v1/models, GET /v1/voices, POST /v1/text-to-speech/{voice_id}/with-timestamps.
// Aucune génération payante sans autorisation explicite (voir `synthetiser`).

export const CODES_EL = ["E_CLE_ABSENTE", "E_AUTH", "E_PERMISSION", "E_QUOTA", "E_LIMITE_DEBIT", "E_INDISPONIBLE", "E_DELAI", "E_RESEAU", "E_REQUETE", "E_REPONSE", "E_NON_AUTORISE"] as const;
export type CodeEL = (typeof CODES_EL)[number];

export class ErreurElevenLabs extends Error {
  code: CodeEL;
  http: number | null;
  reessayable: boolean;
  constructor(code: CodeEL, http: number | null, message: string, reessayable = false) {
    super(expurger(message));
    this.code = code;
    this.http = http;
    this.reessayable = reessayable;
  }
}

/** Retire toute chaîne qui ressemble à une clé (sk_…) ou à la valeur de la clé configurée. */
export const expurger = (s: string) => {
  const cle = process.env.ELEVENLABS_API_KEY?.trim();
  let t = s.replace(/sk_[A-Za-z0-9]{8,}/g, "[clé masquée]");
  if (cle && cle.length >= 8) t = t.split(cle).join("[clé masquée]");
  return t.slice(0, 500);
};

export const clePresente = () => Boolean(process.env.ELEVENLABS_API_KEY?.trim());
const base = () => (process.env.ELEVENLABS_BASE_URL ?? "https://api.elevenlabs.io").replace(/\/$/, "");

/**
 * Traduit une réponse HTTP en erreur DOTENDI. Le classement repose sur le code HTTP ; le champ `detail` du corps
 * (statut et message renvoyés par ElevenLabs) sert seulement à préciser, sans valeur supposée à l'avance.
 */
export const classerErreur = (http: number, corps: string): ErreurElevenLabs => {
  let detail = corps;
  let statut = "";
  try {
    const j = JSON.parse(corps) as { detail?: { status?: string; message?: string } | string };
    if (typeof j.detail === "string") detail = j.detail;
    else if (j.detail) {
      statut = j.detail.status ?? "";
      detail = [j.detail.status, j.detail.message].filter(Boolean).join(" : ");
    }
  } catch { /* corps non JSON : gardé tel quel (tronqué, expurgé) */ }
  const quota = /quota|credit|limit_reached|insufficient/i.test(statut || detail);
  if (http === 402 || ((http === 401 || http === 403) && quota)) return new ErreurElevenLabs("E_QUOTA", http, `Quota ou crédits insuffisants (HTTP ${http}) : ${detail}`);
  if (http === 401) return new ErreurElevenLabs("E_AUTH", http, `Authentification refusée (HTTP 401) : ${detail}`);
  if (http === 403) return new ErreurElevenLabs("E_PERMISSION", http, `Permission refusée (HTTP 403) : ${detail}`);
  if (http === 429) return new ErreurElevenLabs("E_LIMITE_DEBIT", http, `Trop de requêtes (HTTP 429) : ${detail}`, true);
  if (http >= 500) return new ErreurElevenLabs("E_INDISPONIBLE", http, `Service indisponible (HTTP ${http}) : ${detail}`, true);
  return new ErreurElevenLabs("E_REQUETE", http, `Requête refusée (HTTP ${http}) : ${detail}`);
};

type Options = { delaiMs?: number; tentatives?: number; signal?: AbortSignal };
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Appel REST. Lectures (GET) : jusqu'à `tentatives` essais sur 429, 5xx et délai dépassé, avec attente croissante.
 * Écritures payantes : appelées avec tentatives = 1 (une nouvelle tentative pourrait être facturée deux fois).
 */
const requete = async <T>(methode: "GET" | "POST", chemin: string, corps: unknown, o: Options = {}): Promise<{ data: T; entetes: Headers }> => {
  const cle = process.env.ELEVENLABS_API_KEY?.trim();
  if (!cle) throw new ErreurElevenLabs("E_CLE_ABSENTE", null, "Clé ElevenLabs absente côté serveur (ELEVENLABS_API_KEY dans .env.local).");
  const essais = Math.max(1, o.tentatives ?? (methode === "GET" ? 3 : 1));
  let derniere: ErreurElevenLabs | null = null;
  for (let i = 0; i < essais; i++) {
    if (i) await attendre(400 * 2 ** (i - 1));
    const delai = AbortSignal.timeout(o.delaiMs ?? 20_000);
    const signal = o.signal ? AbortSignal.any([o.signal, delai]) : delai;
    try {
      const r = await fetch(`${base()}${chemin}`, {
        method: methode, signal,
        headers: { "xi-api-key": cle, Accept: "application/json", ...(corps ? { "Content-Type": "application/json" } : {}) },
        body: corps ? JSON.stringify(corps) : undefined,
      });
      const texte = await r.text();
      if (!r.ok) {
        derniere = classerErreur(r.status, texte);
        if (derniere.reessayable && i + 1 < essais) continue;
        throw derniere;
      }
      try {
        return { data: JSON.parse(texte) as T, entetes: r.headers };
      } catch {
        throw new ErreurElevenLabs("E_REPONSE", r.status, `Réponse illisible (JSON attendu, ${texte.length} octets reçus).`);
      }
    } catch (e) {
      if (e instanceof ErreurElevenLabs) {
        if (e.reessayable && i + 1 < essais) { derniere = e; continue; }
        throw e;
      }
      const nom = (e as Error).name;
      derniere = nom === "TimeoutError" || (nom === "AbortError" && delai.aborted)
        ? new ErreurElevenLabs("E_DELAI", null, `Délai dépassé (${o.delaiMs ?? 20_000} ms) sur ${methode} ${chemin}.`, true)
        : nom === "AbortError"
          ? new ErreurElevenLabs("E_REQUETE", null, "Requête annulée.")
          : new ErreurElevenLabs("E_RESEAU", null, `Réseau injoignable : ${(e as Error).message}`, true);
      if (derniere.reessayable && i + 1 < essais) continue;
      throw derniere;
    }
  }
  throw derniere ?? new ErreurElevenLabs("E_RESEAU", null, "Échec sans réponse.");
};

// ---------- Lectures (gratuites) ----------
export type Abonnement = { tier: string; status: string; character_count: number; character_limit: number; next_character_count_reset_unix: number | null };
export const abonnement = async (o?: Options) => (await requete<Abonnement>("GET", "/v1/user/subscription", null, o)).data;

export type Modele = { model_id: string; name?: string; can_do_text_to_speech?: boolean; maximum_text_length_per_request?: number; model_rates?: { character_cost_multiplier: number; cost_discount_multiplier?: number }; languages?: { language_id: string; name: string }[] };
export const modeles = async (o?: Options) => (await requete<Modele[]>("GET", "/v1/models", null, o)).data;

export type Voix = { voice_id: string; name: string; category?: string; labels?: Record<string, string>; preview_url?: string };
export const listeVoix = async (o?: Options) => (await requete<{ voices: Voix[] }>("GET", "/v1/voices", null, o)).data.voices;

/**
 * Estimation SANS génération : caractères envoyés (balises comprises, car elles font partie du texte) × multiplicateur
 * de coût du modèle publié par GET /v1/models, ramené au solde de l'abonnement. Ce n'est pas une facture.
 */
export const estimer = (texte: string, modele: Modele | undefined, ab?: Abonnement) => {
  const caracteres = [...texte].length;
  const mult = modele?.model_rates?.character_cost_multiplier ?? null;
  const remise = modele?.model_rates?.cost_discount_multiplier ?? 1;
  const credits = mult === null ? null : Math.ceil(caracteres * mult * remise);
  const restant = ab ? ab.character_limit - ab.character_count : null;
  return { caracteres, multiplicateur: mult, remise, creditsEstimes: credits, soldeRestant: restant, suffisant: credits !== null && restant !== null ? credits <= restant : null, depassementMaxRequete: modele?.maximum_text_length_per_request ? caracteres > modele.maximum_text_length_per_request : false };
};

// ---------- Génération (payante) ----------
export type DemandeSynthese = { voiceId: string; texte: string; modelId: string; languageCode?: string; stability?: number; similarityBoost?: number; seed?: number; outputFormat?: string };
export type ResultatSynthese = { audio: Uint8Array; alignement: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] } | null; requestId: string | null };

/**
 * Synthèse avec horodatage des caractères. PAYANTE : exige `autorisation` (décision humaine tracée : qui, quand,
 * budget en caractères). Sans elle, ou si le texte dépasse le budget, rien n'est envoyé. Une seule tentative.
 */
export const synthetiser = async (d: DemandeSynthese, autorisation: { par: string; le: string; budgetCaracteres: number } | null, o?: Options): Promise<ResultatSynthese> => {
  if (!autorisation?.par || !autorisation.le) throw new ErreurElevenLabs("E_NON_AUTORISE", null, "Génération payante refusée : aucune autorisation humaine.");
  if ([...d.texte].length > autorisation.budgetCaracteres) throw new ErreurElevenLabs("E_NON_AUTORISE", null, `Génération refusée : ${[...d.texte].length} caractères pour un budget autorisé de ${autorisation.budgetCaracteres}.`);
  const corps = {
    text: d.texte, model_id: d.modelId,
    ...(d.languageCode ? { language_code: d.languageCode } : {}),
    ...(d.stability !== undefined || d.similarityBoost !== undefined ? { voice_settings: { ...(d.stability !== undefined ? { stability: d.stability } : {}), ...(d.similarityBoost !== undefined ? { similarity_boost: d.similarityBoost } : {}) } } : {}),
    ...(d.seed !== undefined ? { seed: d.seed } : {}),
  };
  const { data, entetes } = await requete<{ audio_base64: string; alignment: ResultatSynthese["alignement"] }>("POST", `/v1/text-to-speech/${encodeURIComponent(d.voiceId)}/with-timestamps?output_format=${encodeURIComponent(d.outputFormat ?? "mp3_44100_128")}`, corps, { ...o, tentatives: 1, delaiMs: o?.delaiMs ?? 120_000 });
  if (!data.audio_base64) throw new ErreurElevenLabs("E_REPONSE", 200, "Réponse sans audio.");
  return { audio: new Uint8Array(Buffer.from(data.audio_base64, "base64")), alignement: data.alignment ?? null, requestId: entetes.get("request-id") };
};
