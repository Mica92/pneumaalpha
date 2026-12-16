// Only a deliberate same-tab click arms a comparison. URLs, reloads and
// history alone must never authorize paid work. Keep no private text here.
let pending: { id: string; seats: string; until: number } | undefined;

export function requestComparison(id: string | undefined, seats: string) {
  pending = id ? { id, seats, until: Date.now() + 15000 } : undefined;
}

export function takeComparison(id: string | undefined, seats: string) {
  const click = pending;
  pending = undefined;
  return !!click && click.id === id && click.seats === seats && Date.now() <= click.until;
}

export function validSelection<T extends string>(
  raw: string,
  isValid: (id: string) => id is T,
  max: number,
) {
  const values = raw.split(",").map((s) => s.trim());
  const seats = [...new Set(values.filter(isValid))].slice(0, max);
  return { seats, complete: seats.length >= 2 && seats.length === values.length };
}

export function canCompare(topic: string, count: number) {
  const length = topic.trim().length;
  return length >= 3 && length <= 1200 && count >= 2;
}

export function createGate() {
  let active = false;
  return async (action: () => Promise<void>) => {
    if (active) return;
    active = true;
    try {
      await action();
    } finally {
      active = false;
    }
  };
}
