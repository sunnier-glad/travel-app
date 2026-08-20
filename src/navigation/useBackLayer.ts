import { useEffect } from "react";
import { registerBackLayer } from "./backLayerRegistry";

export function useBackLayer(id: string, active: boolean, onClose: () => void, priority = 0) {
  useEffect(() => {
    if (!active) return;
    return registerBackLayer(id, onClose, priority);
  }, [active, id, onClose, priority]);
}
