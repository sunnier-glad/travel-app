type BackLayer = {
  id: string;
  priority: number;
  order: number;
  onClose: () => void;
};

let orderCounter = 0;
let layers: BackLayer[] = [];

function getTopLayer() {
  return [...layers].sort((left, right) => {
    if (left.priority !== right.priority) {
      return right.priority - left.priority;
    }
    return right.order - left.order;
  })[0];
}

export function registerBackLayer(id: string, onClose: () => void, priority = 0) {
  const entry: BackLayer = {
    id,
    priority,
    order: ++orderCounter,
    onClose
  };

  layers = [...layers.filter((layer) => layer.id !== id), entry];

  return () => {
    layers = layers.filter((layer) => layer.id !== id);
  };
}

export function runTopBackLayer() {
  const topLayer = getTopLayer();
  if (!topLayer) return false;
  topLayer.onClose();
  return true;
}

export function clearBackLayers() {
  layers = [];
  orderCounter = 0;
}
