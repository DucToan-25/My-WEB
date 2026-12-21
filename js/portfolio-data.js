(() => {
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  async function load() {
    const response = await fetch('/api/portfolio');
    if (!response.ok) return;
    const { projects, skills, journey } = await response.json();
    const grid = document.querySelector('.projects-grid');
    if (grid && Array.isArray(projects)) {
      const cards = projects.map(p => {
        const card = element('a', 'project-card');
        card.href = '/view/project-status.html?slug=' + encodeURIComponent(p.slug);
        const picture = element('div', 'project-image');
        const img = element('img');
        img.src = p.image; img.alt = p.title; img.loading = 'lazy';
        picture.append(img);
        const content = element('div', 'project-content');
        const tags = element('div', 'tags');
        p.tags.forEach(tag => tags.append(element('span', '', tag)));
        content.append(element('span', 'project-category', p.category), element('h3', '', p.title), element('p', '', p.description), tags);
        card.append(picture, content);
        return card;
      });
      grid.replaceChildren(...cards);
    }
    const skillGrid = document.querySelector('.skills-grid');
    if (skillGrid && Array.isArray(skills)) {
      skillGrid.replaceChildren(...skills.map(s => {
        const card = element('div', 'skill-card');
        const detail = element('div');
        detail.append(element('h3', '', s.name), element('p', '', s.description));
        const level = element('div', 'skill-level');
        const bar = element('span');
        bar.style.width = Math.min(100, Math.max(0, Number(s.level))) + '%';
        level.append(bar);
        card.append(element('div', 'skill-icon', s.label), detail, level);
        return card;
      }));
    }
    const timeline = document.querySelector('.timeline');
    if (timeline && Array.isArray(journey)) {
      timeline.replaceChildren(...journey.map((j, i) => {
        const item = element('div', 'timeline-item');
        const content = element('div', 'timeline-content');
        content.append(element('span', '', j.period), element('h3', '', j.title), element('p', '', j.description));
        item.append(element('div', 'timeline-dot', String(i + 1).padStart(2, '0')), content);
        return item;
      }));
    }
  }
  load().catch(() => { /* Keep the original portfolio content when the API is unavailable. */ });
})();
