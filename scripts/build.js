import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

if (process.env.VERCEL_ENV === 'production' && process.env.DATABASE_URL) {
  await import('./setup-db.js');
}

const root = new URL('../', import.meta.url);
const output = new URL('../dist/', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'css', 'js', 'image', 'view', 'yeu', 'admin']) {
  await cp(new URL(name, root), new URL(name, output), { recursive: true });
}
console.log('Đã tạo thư mục dist:', fileURLToPath(output));
