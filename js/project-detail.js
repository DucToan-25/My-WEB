(() => {
  const slug = new URLSearchParams(location.search).get('slug');
  const title = document.getElementById('detailTitle');
  const description = document.getElementById('detailDescription');
  const status = document.getElementById('detailStatus');
  if (!slug) return;
  fetch('/api/project?slug=' + encodeURIComponent(slug)).then(async response => {
    if (!response.ok) throw new Error('unavailable');
    const p = await response.json();
    title.textContent = p.title; description.textContent = p.description; status.textContent = p.status;
    document.title = p.title + ' | Đức Toàn';
  }).catch(() => { title.textContent = 'Chưa tải được dự án'; description.textContent = 'Vui lòng quay lại danh sách và thử lại sau.'; });
})();
