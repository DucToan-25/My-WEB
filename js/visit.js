// Count home page loads without collecting visitor identifiers.
fetch('/api/visit', { method: 'POST', keepalive: true }).catch(() => {});
