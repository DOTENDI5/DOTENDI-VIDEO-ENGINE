"use client";

import { LibraryApp } from "../../components/library/LibraryApp";

/** Bibliothèque de ressources DOTENDI : catalogue, aperçus, packs, rapport. */
export default function LibraryPage() {
  return (
    <main lang="fr" className="min-h-screen bg-[#0b0d17] text-zinc-100">
      <LibraryApp />
    </main>
  );
}
