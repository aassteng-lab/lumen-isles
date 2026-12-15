import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'www');

const items = [
  'index.html',
  'styles.css',
  'manifest.json',
  'src',
  'vendor'
];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const name of items) {
  const srcPath = path.join(rootDir, name);
  const dstPath = path.join(outDir, name);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`找不到必要檔案或目錄：${name}`);
  }
  fs.cpSync(srcPath, dstPath, { recursive: true });
}

console.log('✅ 已同步乾淨遊戲資源至 www/，可供 Capacitor 打包 iOS 與 Android App。');
