(() => {
  const root = document.getElementById('dtChatbot');
  if (!root) return;
  const $ = selector => root.querySelector(selector);
  const box = $('#dtChatMessages'), input = $('#dtChatInput'), toggle = $('#dtMascot');
  let busy = false, generation = 0;
  function message(text, role = 'bot') {
    const node = document.createElement('div');
    node.className = 'dt-message ' + role; node.textContent = text;
    box.append(node); box.scrollTop = box.scrollHeight;
    return node;
  }
  function suggestions(items) {
    const row = $('#dtSuggestions'); row.replaceChildren();
    for (const text of items) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'dt-quick-btn'; button.textContent = text;
      button.addEventListener('click', () => send(text)); row.append(button);
    }
  }
  const initial = ['Giới thiệu về Toàn', 'Có những dự án nào?', 'Tôi có thể hỏi gì?'];
  function reset() {
    generation++; busy = false; box.replaceChildren();
    message('Xin chào! Mình là ĐT AI, trợ lý tra cứu thông tin portfolio.'); suggestions(initial);
  }
  async function send(raw) {
    const question = String(raw).trim().slice(0, 500);
    if (!question || busy) return;
    const current = generation;
    busy = true; input.value = ''; message(question, 'user');
    const pending = message('Đang tra cứu…');
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question }) });
      if (!response.ok) throw new Error('unavailable');
      const result = await response.json();
      if (current !== generation) return;
      pending.remove(); message(result.answer); suggestions(result.follow || initial);
    } catch {
      if (current !== generation) return;
      pending.remove(); message('Chưa kết nối được dữ liệu. Vui lòng thử lại sau.'); suggestions(initial);
    } finally { if (current === generation) busy = false; }
  }
  function open(on) {
    root.classList.toggle('active', on); toggle.setAttribute('aria-expanded', String(on));
    $('#dtChatPanel').setAttribute('aria-hidden', String(!on));
    if (on) input.focus();
  }
  toggle.addEventListener('click', () => open(!root.classList.contains('active')));
  $('#dtChatClose').addEventListener('click', () => open(false));
  $('#dtClear').addEventListener('click', reset);
  $('#dtChatForm').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('active')) { open(false); toggle.focus(); } });
  reset();
})();
