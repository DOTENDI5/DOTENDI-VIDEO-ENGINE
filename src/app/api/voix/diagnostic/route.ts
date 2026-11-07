import { handle, ok } from "../../../../server/http.ts";
import { exiger } from "../../../../missions/acces.ts";
import { ErreurElevenLabs, abonnement, clePresente, estimer, listeVoix, modeles } from "../../../../voix/elevenlabs.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PHRASE_TEST = "Bonjour, voici ma voix. Est-elle adaptée à votre vidéo ?";
const echec = (e: unknown) => (e instanceof ErreurElevenLabs ? { ok: false, code: e.code, http: e.http, message: e.message } : { ok: false, code: "E_INTERNE", http: null, message: String((e as Error)?.message ?? e).slice(0, 300) });

/**
 * Diagnostic ElevenLabs SANS génération ni dépense : présence de la clé (oui/non, jamais sa valeur), authentification
 * réelle (abonnement), liste des voix, modèle eleven_v4, estimation de coût d'une phrase courte. Lecture seule.
 */
export const GET = (req: Request) =>
  handle(async () => {
    exiger(req, "lecture");
    const presente = clePresente();
    if (!presente) return ok({ clePresente: false, prochaineAction: "Ajouter ELEVENLABS_API_KEY dans .env.local puis redémarrer le serveur." });
    let ab = null;
    let auth: Record<string, unknown>;
    try {
      ab = await abonnement();
      auth = { ok: true, http: 200, tier: ab.tier, statut: ab.status, caracteresUtilises: ab.character_count, limite: ab.character_limit, restant: ab.character_limit - ab.character_count, renouvellement: ab.next_character_count_reset_unix ? new Date(ab.next_character_count_reset_unix * 1000).toISOString() : null };
    } catch (e) {
      auth = echec(e);
    }
    let voix: Record<string, unknown>;
    try {
      const v = await listeVoix();
      const fr = v.filter((x) => (x.labels?.language ?? "").toLowerCase().startsWith("fr"));
      voix = { ok: true, nombre: v.length, francaises: fr.map((x) => ({ voiceId: x.voice_id, nom: x.name, categorie: x.category ?? null })), categories: [...new Set(v.map((x) => x.category ?? "inconnue"))], clonees: v.filter((x) => x.category === "cloned").map((x) => ({ voiceId: x.voice_id, nom: x.name })) };
    } catch (e) {
      voix = echec(e);
    }
    let modele: Record<string, unknown> = {};
    let estimation: Record<string, unknown>;
    try {
      const m = await modeles();
      const v4 = m.find((x) => x.model_id === "eleven_v4");
      modele = { ok: true, eleven_v4: v4 ? { disponible: true, tts: v4.can_do_text_to_speech ?? null, multiplicateur: v4.model_rates?.character_cost_multiplier ?? null, maxCaracteresRequete: v4.maximum_text_length_per_request ?? null, francais: (v4.languages ?? []).some((l) => l.language_id.startsWith("fr")) } : { disponible: false }, modelesTts: m.filter((x) => x.can_do_text_to_speech).map((x) => x.model_id) };
      estimation = { ok: Boolean(v4), texte: PHRASE_TEST, modele: "eleven_v4", ...estimer(PHRASE_TEST, v4, ab ?? undefined), genere: false };
    } catch (e) {
      modele = echec(e);
      estimation = { ok: false, raison: "liste des modèles indisponible" };
    }
    return ok({ clePresente: true, authentification: auth, voix, modele, estimation });
  });
