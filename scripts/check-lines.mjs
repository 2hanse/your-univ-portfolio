import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function countLines(content) {
  if (content.length === 0) return 0;
  return content.split('\n').length - (content.endsWith('\n') ? 1 : 0);
}

export function shouldCheck(path) {
  if (
    /(^|\/)(node_modules|\.next|dist|coverage|\.git|\.vercel|\.temp|\.branches)(\/|$)/.test(
      path,
    )
  )
    return false;
  if (
    /\.(md|mdx)$/.test(path) ||
    /(^|\/)(pnpm-lock.yaml|next-env.d.ts)$/.test(path)
  )
    return false;
  return (
    /\.(ts|tsx|js|jsx|mjs|cjs|json|yaml|yml|toml|sql|css|sh)$/.test(path) ||
    /(^|\/)(\.gitignore|\.prettierignore|\.editorconfig|\.npmrc|\.nvmrc|\.env\.example)$/.test(
      path,
    )
  );
}

export async function checkFiles(paths) {
  const violations = [];
  for (const path of paths.filter(shouldCheck)) {
    try {
      const lines = countLines(await readFile(path, 'utf8'));
      if (lines > 600) violations.push(`${path}: ${lines} lines (maximum 600)`);
    } catch (error) {
      // Git also lists tracked files deleted in the current working tree.
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return violations;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const files = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { encoding: 'utf8' },
  )
    .split('\0')
    .filter(Boolean);
  const violations = await checkFiles([...new Set(files)]);
  if (violations.length > 0) {
    console.error(violations.join('\n'));
    process.exitCode = 1;
  } else {
    console.info(
      'All handwritten source/configuration files are within 600 lines.',
    );
  }
}
