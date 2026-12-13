// The owner's first-day checklist remembers, per café on this device, the steps the server
// cannot see (QR poster opened, kitchen screen opened) and whether the list was hidden.
const keyFor = (restaurantId) => `scanserve.setup.${restaurantId}`;

export function readSetup(restaurantId) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(restaurantId))) ?? {};
  } catch {
    return {};
  }
}

// markSetup(id, { qr: true }) — merges into what is saved. Storage can be blocked (private mode);
// then the checklist simply asks again next time.
export function markSetup(restaurantId, changes) {
  try {
    const next = { ...readSetup(restaurantId), ...changes };
    localStorage.setItem(keyFor(restaurantId), JSON.stringify(next));
  } catch {
    // Not saved.
  }
}
