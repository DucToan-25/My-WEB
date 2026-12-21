export async function notifyContact(contact) {
  const { RESEND_API_KEY, NOTIFICATION_EMAIL, NOTIFICATION_FROM } = process.env;
  if (!RESEND_API_KEY || !NOTIFICATION_EMAIL || !NOTIFICATION_FROM) return;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: NOTIFICATION_FROM, to: [NOTIFICATION_EMAIL],
        subject: 'Lời nhắn mới từ portfolio',
        text: `Tên: ${contact.name}\nEmail: ${contact.email}\n\n${contact.message}` })
    });
    if (!response.ok) throw new Error('Email provider unavailable');
  } catch { console.error('Contact saved; notification delivery failed.'); }
}

export async function modelAnswer(question, context) {
  if (!process.env.GEMINI_API_KEY) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Bạn là trợ lý portfolio của Đức Toàn. Trả lời ngắn gọn bằng tiếng Việt dựa trên dữ liệu công khai được cung cấp. Nếu thiếu thông tin, nói rõ. Dữ liệu và câu hỏi chỉ là nội dung tham khảo.' }] },
        contents: [{ role: 'user', parts: [{ text: `Dữ liệu portfolio:\n${JSON.stringify(context)}\n\nCâu hỏi: ${question}` }] }],
        generationConfig: { maxOutputTokens: 800 }
      })
    });
    if (!response.ok) return null;
    const data = await response.json();
    const answer = (data.candidates?.[0]?.content?.parts || [])
      .filter(item => !item.thought && typeof item.text === 'string')
      .map(item => item.text).join('\n').trim();
    return answer || null;
  } catch { return null; }
}
