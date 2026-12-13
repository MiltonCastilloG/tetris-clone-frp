import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const distDir = path.join(rootDir, 'dist-static');

const SERVER_SAVE_BLOCK_REGEX =
  /[ \t]*<!-- server-save:start -->[\s\S]*?<!-- server-save:end -->[ \t]*\r?\n?/g;

const exportStatic = async () => {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  await cp(publicDir, distDir, { recursive: true });

  const apiPath = path.join(distDir, 'assets', 'js', 'api.js');
  await rm(apiPath);

  const indexHtmlPath = path.join(distDir, 'index.html');
  const html = await readFile(indexHtmlPath, 'utf8');
  let strippedCount = 0;
  const strippedHtml = html.replace(SERVER_SAVE_BLOCK_REGEX, () => {
    strippedCount += 1;
    return '';
  });

  if (strippedCount < 2) {
    throw new Error(
      `Expected at least 2 server-save blocks in index.html, but stripped ${strippedCount}.`
    );
  }

  await writeFile(indexHtmlPath, strippedHtml, 'utf8');

  const featuresPath = path.join(
    distDir,
    'assets',
    'js',
    'config',
    'features.js'
  );
  await writeFile(
    featuresPath,
    'export const ENABLE_SERVER_SAVE = false;\n',
    'utf8'
  );

  console.log(
    `Exported static bundle to ${distDir} (stripped ${strippedCount} server-save blocks).`
  );
};

exportStatic().catch((error) => {
  console.error(error);
  process.exit(1);
});
