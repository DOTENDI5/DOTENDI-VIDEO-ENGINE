import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { emptyHistory, historyShortcut, recordChange, redo, undo } from "../../src/editor/history.ts";

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) => ({ key: k, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...mods });

describe("historique annuler / rétablir", () => {
  it("annule puis rétablit une modification", () => {
    const h = recordChange(emptyHistory<number>(), 1, 0);
    const u = undo(h, 2)!;
    assert.equal(u.value, 1);
    const r = redo(u.history, u.value)!;
    assert.equal(r.value, 2);
    assert.equal(undo(r.history, 2)!.value, 1);
  });

  it("ne fait rien sans historique", () => {
    assert.equal(undo(emptyHistory<number>(), 1), null);
    assert.equal(redo(emptyHistory<number>(), 1), null);
  });

  it("regroupe les modifications rapprochées (glissement d'un curseur) en une seule étape", () => {
    let h = emptyHistory<number>();
    h = recordChange(h, 10, 0);
    h = recordChange(h, 11, 100);
    h = recordChange(h, 12, 700);
    assert.deepEqual(h.past, [10]);
    h = recordChange(h, 13, 2000);
    assert.deepEqual(h.past, [10, 13]);
  });

  it("ne regroupe pas une modification faite juste après une annulation", () => {
    let h = recordChange(emptyHistory<number>(), 1, 0);
    h = undo(h, 2)!.history;
    h = recordChange(h, 1, 100);
    assert.deepEqual(h.past, [1]);
    assert.deepEqual(h.future, []);
  });

  it("une nouvelle modification efface le rétablir", () => {
    let h = recordChange(emptyHistory<number>(), 1, 0);
    h = undo(h, 2)!.history;
    assert.equal(h.future.length, 1);
    h = recordChange(h, 1, 5000);
    assert.equal(h.future.length, 0);
  });

  it("borne la taille de l'historique", () => {
    let h = emptyHistory<number>();
    for (let i = 0; i < 10; i++) h = recordChange(h, i, i * 1000, 800, 3);
    assert.deepEqual(h.past, [7, 8, 9]);
  });

  it("raccourcis Ctrl+Z, Ctrl+Maj+Z, Ctrl+Y, ignorés pendant la saisie de texte", () => {
    assert.equal(historyShortcut(key("z", { ctrlKey: true }), false), "undo");
    assert.equal(historyShortcut(key("Z", { ctrlKey: true, shiftKey: true }), false), "redo");
    assert.equal(historyShortcut(key("y", { ctrlKey: true }), false), "redo");
    assert.equal(historyShortcut(key("z", { metaKey: true }), false), "undo");
    assert.equal(historyShortcut(key("z", { ctrlKey: true }), true), null);
    assert.equal(historyShortcut(key("z"), false), null);
    assert.equal(historyShortcut(key("z", { ctrlKey: true, altKey: true }), false), null);
  });
});
