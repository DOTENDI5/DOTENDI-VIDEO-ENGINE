"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectSettings } from "../../editor/types";
import { type Job, type ProjectState, api } from "./api";

const ACTIVE = (j: Job) => j.status === "en-cours" || j.status === "en-attente";

/**
 * État d'un projet côté interface :
 * - réglages modifiés localement (aperçu immédiat) puis enregistrés après 600 ms sans changement ;
 * - suivi des tâches serveur toutes les secondes tant qu'une tâche est active ;
 * - rechargement de l'état quand une tâche se termine (silences, transcription, rendu).
 */
export const useProject = (id: string) => {
  const [state, setState] = useState<ProjectState | null>(null);
  const [settings, setSettingsLocal] = useState<ProjectSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<"idle" | "pending" | "saved" | "error">("idle");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<ProjectSettings | null>(null);

  const reload = useCallback(async () => {
    try {
      const s = await api.project(id);
      setState(s);
      setSettingsLocal((cur) => cur ?? s.project.settings);
      setError(null);
      return s;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (!latest.current) return;
    try {
      const res = await api.saveSettings(id, latest.current);
      latest.current = null;
      setSaving("saved");
      return res.settings;
    } catch (e) {
      setSaving("error");
      setError(`Réglages non enregistrés : ${(e as Error).message}`);
    }
  }, [id]);

  const setSettings = useCallback(
    (update: (s: ProjectSettings) => ProjectSettings) => {
      setSettingsLocal((cur) => {
        if (!cur) return cur;
        const next = update(structuredClone(cur));
        latest.current = next;
        setSaving("pending");
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => void flush(), 600);
        return next;
      });
    },
    [flush],
  );

  // Suivi des tâches actives.
  const jobs = state?.jobs ?? [];
  const activeIds = jobs.filter(ACTIVE).map((j) => j.id).join(",");
  useEffect(() => {
    if (!activeIds) return;
    const timer = setInterval(async () => {
      const updated = await Promise.all(activeIds.split(",").map((jid) => api.job(jid).catch(() => null)));
      setState((s) => (s ? { ...s, jobs: s.jobs.map((j) => updated.find((u) => u?.id === j.id) ?? j) } : s));
      if (updated.some((u) => u && !ACTIVE(u))) await reload();
    }, 1000);
    return () => clearInterval(timer);
  }, [activeIds, reload]);

  /** Lance une tâche après avoir enregistré les réglages en attente (le serveur lit les réglages enregistrés). */
  const runJob = useCallback(
    async (start: () => Promise<Job>) => {
      setError(null);
      try {
        await flush();
        const job = await start();
        setState((s) => (s ? { ...s, jobs: [job, ...s.jobs.filter((j) => j.id !== job.id)] } : s));
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [flush],
  );

  return { state, settings, setSettings, reload, error, setError, saving, runJob, flush };
};
