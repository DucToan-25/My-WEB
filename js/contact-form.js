(() => {
  const form = document.getElementById('contactForm');
  const result = document.getElementById('contactResult');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button'); button.disabled = true;
    result.textContent = 'Đang gửi…';
    try {
      const response = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      if (!response.ok) throw new Error('send failed');
      form.reset(); result.textContent = 'Đã lưu lời nhắn. Cảm ơn bạn!';
    } catch { result.textContent = 'Chưa gửi được. Vui lòng thử lại hoặc liên hệ qua email.'; }
    finally { button.disabled = false; }
  });
})();
