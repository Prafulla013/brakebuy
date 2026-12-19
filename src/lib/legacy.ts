const renamed: [string, string][] = [
  ['skipwise-data', 'brakebuy-data'],
  ['skipwise-rates', 'brakebuy-rates'],
];

function moveOldKeys() {
  try {
    for (const [from, to] of renamed) {
      const old = localStorage.getItem(from);
      if (old !== null && localStorage.getItem(to) === null) localStorage.setItem(to, old);
    }
  } catch {
    return;
  }
}

moveOldKeys();
