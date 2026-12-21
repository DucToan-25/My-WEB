import { readFile } from 'node:fs/promises';
import { database } from '../lib/db.js';

const sql = database();
const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
const seed = JSON.parse(await readFile(new URL('../db/seed.json', import.meta.url), 'utf8'));
for (const statement of schema.split(';').map(s => s.trim()).filter(Boolean)) {
  await sql.query(statement);
}
for (const [i, p] of seed.projects.entries()) {
  await sql`INSERT INTO projects (slug, title, category, description, tags, image, status, sort_order)
    VALUES (${p.slug}, ${p.title}, ${p.category}, ${p.description}, ${p.tags}, ${p.image}, ${p.status}, ${i})
    ON CONFLICT (slug) DO NOTHING`;
}
for (const [i, s] of seed.skills.entries()) {
  await sql`INSERT INTO skills (name, description, level, label, sort_order)
    VALUES (${s.name}, ${s.description}, ${s.level}, ${s.label}, ${i}) ON CONFLICT (name) DO NOTHING`;
}
for (const [i, j] of seed.journey.entries()) {
  await sql`INSERT INTO journey (id, period, title, description, sort_order)
    VALUES (${j.id}, ${j.period}, ${j.title}, ${j.description}, ${i}) ON CONFLICT (id) DO NOTHING`;
}
for (const f of seed.faq) {
  await sql`INSERT INTO faq (id, keywords, answer, follow)
    VALUES (${f.id}, ${f.keywords}, ${f.answer}, ${f.follow}) ON CONFLICT (id) DO NOTHING`;
}
console.log('Đã tạo bảng và thêm dữ liệu ban đầu.');
