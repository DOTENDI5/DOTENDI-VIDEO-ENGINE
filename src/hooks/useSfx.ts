import { useCallback } from "react";
import { chime, impact, riser, tick, whoosh } from "../sfx/audioEngine";

export const useSfx = () => {
  return useCallback((event: string) => {
    switch (event) {
      case "whoosh":
        whoosh();
        break;
      case "tick":
        tick();
        break;
      case "chime":
        chime();
        break;
      case "impact":
        impact();
        break;
      case "riser":
        riser();
        break;
      default:
        break;
    }
  }, []);
};
