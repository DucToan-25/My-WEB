const $ = id => document.getElementById(id);
const form = $('projectForm');
const logoutBtn = $('logoutBtn');

function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

async function post(path, data) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (response.status === 401) {
    window.location.href = '/admin/login';
    throw new Error('Phiên đăng nhập đã hết hạn.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Không thực hiện được.');
}

function reset() {
  form.reset();
  form.elements.slug.value = '';
  $('formTitle').textContent = 'Thêm dự án';
}

function edit(project) {
  for (const key of ['slug', 'title', 'category', 'description', 'status', 'image']) {
    form.elements[key].value = project[key];
  }
  form.elements.tags.value = project.tags.join(', ');
  $('formTitle').textContent = 'Sửa dự án';
  form.scrollIntoView({ behavior: 'smooth' });
}

async function load() {
  try {
    const response = await fetch('/api/admin/data');
    if (response.status === 401) {
      window.location.href = '/admin/login';
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    $('notice').textContent = '';
    const counts = new Map(data.views.map(v => [v.day, Number(v.views)]));
    $('total').textContent = [...counts.values()].reduce((a, b) => a + b, 0).toLocaleString('vi-VN');
    $('unread').textContent = data.messages.filter(m => !m.read_at).length;
    const days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() - 29 + i);
      const day = date.toISOString().slice(0, 10);
      return { day, count: counts.get(day) || 0 };
    });
    const max = Math.max(1, ...days.map(d => d.count));
    $('chart').replaceChildren(...days.map(d => {
      const bar = node('div', undefined, 'bar');
      bar.style.height = Math.max(2, d.count / max * 100) + '%';
      bar.title = `${d.day}: ${d.count}`;
      return bar;
    }));
    $('projects').replaceChildren(...data.projects.map(p => {
      const row = node('div', undefined, 'item');
      const button = node('button', 'Sửa');
      button.addEventListener('click', () => edit(p));
      row.append(node('span', p.title), button);
      return row;
    }));
    $('inbox').replaceChildren(...data.messages.map(m => {
      const item = node('article', undefined, 'mail');
      item.append(
        node('h3', `${m.read_at ? '' : '● '}${m.name}`),
        node('small', `${m.email} · ${new Date(m.created_at).toLocaleString('vi-VN')}`),
        node('p', m.message)
      );
      if (!m.read_at) {
        const button = node('button', 'Đánh dấu đã đọc');
        button.addEventListener('click', async () => {
          try {
            await post('/api/admin/read', { id: m.id });
            await load();
          } catch (e) {
            $('notice').textContent = e.message;
          }
        });
        item.append(button);
      }
      return item;
    }));
    if (!data.messages.length) $('inbox').append(node('p', 'Chưa có lời nhắn.'));
  } catch (e) {
    $('notice').textContent = e.message || 'Không tải được dữ liệu.';
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await post('/api/admin/project', Object.fromEntries(new FormData(form)));
    reset();
    await load();
  } catch (e) {
    $('notice').textContent = e.message;
  }
});

$('reset').addEventListener('click', reset);

logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  try {
    await fetch('/api/admin/logout', { method: 'POST' });
  } finally {
    window.location.href = '/admin/login';
  }
});

load();
