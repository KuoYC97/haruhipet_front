// lint-staged 設定。eslint 有錯就擋 commit，驗證門檻見 .claude/rules/testing-qa.md。
// 獨立成檔而非放進 package.json 的 "lint-staged" 欄位：quote() 需要函式形式，JSON 寫不出來。

const fs = require('fs');
const path = require('path');

/** @param {string[]} files */
const quote = (files) => files.map((f) => `"${f}"`).join(' ');

/** 型別檢查整個專案而非單檔，所以不吃 files；用絕對路徑，不受執行時所在目錄影響 */
const tsc = (project) => `tsc --noEmit -p "${path.join(__dirname, project)}"`;

/** --test-path-pattern 吃 regex：路徑裡的 . 等字元要跳脫，結尾加 $ 避免同前綴的檔被誤匹配 */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 掃 src/app 下所有元件 .ts 的 templateUrl，回傳 Map<模板絕對路徑, 元件 .ts 絕對路徑[]>；只在需要時才呼叫 */
const templateOwners = () => {
  const root = path.join(__dirname, 'src/app');
  const owners = new Map();
  for (const rel of fs.readdirSync(root, { recursive: true })) {
    if (!rel.endsWith('.ts') || rel.endsWith('.spec.ts')) continue;
    const ts = path.join(root, rel);
    const m = /templateUrl:\s*['"]([^'"]+)['"]/.exec(fs.readFileSync(ts, 'utf8'));
    if (!m) continue;
    const html = path.resolve(path.dirname(ts), m[1]);
    owners.set(html, [...(owners.get(html) ?? []), ts]);
  }
  return owners;
};

/**
 * .html 不在 Jest 的相依圖裡，改模板時要另外挑 spec 跑：
 * 1. 同名 .ts 也在暫存：略過，由 --only-changed 涵蓋
 * 2. 有同目錄同名 spec：跑它
 * 3. 否則找 templateUrl 指向此 html 的 .ts（共用模板，如 list-dialog.html），跑它們的同名 spec；
 *    該 .ts 本身也在暫存時略過（--only-changed 已涵蓋）。spec 不存在就略過
 */
const htmlSpecs = (files) => {
  const staged = new Set(files.map((f) => path.resolve(f)));
  const specs = new Set();
  let owners;
  for (const f of files.filter((f) => f.endsWith('.html'))) {
    if (staged.has(path.resolve(f.replace(/\.html$/, '.ts')))) continue;
    const own = path.resolve(f.replace(/\.html$/, '.spec.ts'));
    if (fs.existsSync(own)) {
      specs.add(own);
      continue;
    }
    owners ??= templateOwners();
    for (const ts of owners.get(path.resolve(f)) ?? []) {
      const spec = ts.replace(/\.ts$/, '.spec.ts');
      if (!staged.has(ts) && fs.existsSync(spec)) specs.add(spec);
    }
  }
  return [...specs];
};

module.exports = {
  '*.{ts,html}': (files) => {
    const tasks = [`eslint --fix ${quote(files)}`, `prettier --write ${quote(files)}`];
    if (files.some((f) => f.endsWith('.ts'))) {
      // 依相依關係只跑受這次異動影響的測試；搭配 .husky/pre-commit 的 --hide-unstaged，比對的就是要 commit 的內容
      tasks.push(
        tsc('tsconfig.app.json'),
        tsc('tsconfig.spec.json'),
        'ng test --only-changed',
      );
    }
    const specs = htmlSpecs(files);
    if (specs.length > 0) {
      const pattern = specs.map((f) => escapeRegex(path.relative(__dirname, f))).join('|');
      tasks.push(`ng test --test-path-pattern "(${pattern})$"`);
    }
    return tasks;
  },
  '*.scss': (files) => [`prettier --write ${quote(files)}`],
};
