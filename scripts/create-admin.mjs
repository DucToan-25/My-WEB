import dotenv from 'dotenv';
import readline from 'node:readline';
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

dotenv.config({ path: '.env.local' });

function promptVisible(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function promptHidden(question) {
  if (!process.stdin.isTTY) return promptVisible(question);
  return new Promise((resolve, reject) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    let value = '';
    const onData = (buffer) => {
      const char = buffer.toString('utf8');
      if (char === '\r' || char === '\n' || char === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        resolve(value);
        return;
      }
      if (char === '\u0003') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        reject(new Error('Đã hủy bởi người dùng.'));
        return;
      }
      if (char === '\u007f' || char === '\b') {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.resume();
    stdin.setRawMode(true);
    stdin.on('data', onData);
  });
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL trong .env.local');
  }
  const username = (await promptVisible('Nhập username admin: ')).trim();
  if (!username || username.length > 50) {
    throw new Error('Username không hợp lệ (1-50 ký tự).');
  }
  const password = await promptHidden('Nhập mật khẩu: ');
  if (!password) {
    throw new Error('Mật khẩu không được để trống.');
  }
  const confirm = await promptHidden('Nhập lại mật khẩu: ');
  if (password !== confirm) {
    throw new Error('Mật khẩu xác nhận không khớp.');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const sql = neon(process.env.DATABASE_URL);
  await sql`
    INSERT INTO admins (username, password_hash)
    VALUES (${username}, ${passwordHash})
    ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash
  `;
  console.log(`Đã tạo hoặc cập nhật tài khoản admin: ${username}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
