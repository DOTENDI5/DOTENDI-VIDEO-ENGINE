"use client";

import { useEffect, useState } from "react";
import { Home } from "../../components/editor/Home";
import { Workspace } from "../../components/editor/Workspace";

/** Éditeur automatique DOTENDI : accueil (import, projets) ou espace de montage d'un projet. */
export default function EditorPage() {
  const [projectId, setProjectId] = useState<string | null>(null);

  // Le projet ouvert est gardé dans l'adresse (?projet=…) : un rechargement de page le rouvre.
  useEffect(() => {
    setProjectId(new URLSearchParams(window.location.search).get("projet"));
  }, []);
  const open = (id: string | null) => {
    setProjectId(id);
    const url = id ? `/editor?projet=${encodeURIComponent(id)}` : "/editor";
    window.history.pushState(null, "", url);
  };

  return (
    <main className="min-h-screen bg-night text-zinc-100 [color-scheme:dark]">
      {projectId ? <Workspace key={projectId} id={projectId} onClose={() => open(null)} /> : <Home onOpen={(id) => open(id)} />}
    </main>
  );
}
