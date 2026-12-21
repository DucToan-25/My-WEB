export function normalize(value) {
  return String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function findAnswer(question, entries) {
  const query = normalize(question);
  if (!query) return null;
  const words = new Set(query.split(' '));
  let best = null;
  let highest = 0;
  for (const entry of entries) {
    let score = 0;
    for (const key of entry.keywords) {
      const term = normalize(key);
      if (!term) continue;
      if (query === term) score += 12;
      else if (` ${query} `.includes(` ${term} `)) score += 3 + term.split(' ').length;
      else if (term.split(' ').every(word => words.has(word))) score += 2;
    }
    if (score > highest) { highest = score; best = entry; }
  }
  return highest >= 3 ? best : null;
}
