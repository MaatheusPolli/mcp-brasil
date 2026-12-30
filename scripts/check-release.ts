import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { VERSION } from '../src/server/create-server.js';

export interface ReleaseInfo {
  tag: string;
  packageVersion: string;
  serverVersion: string;
  isPrivate: boolean;
  changelog: string;
}

/** Devolve a lista de problemas que impedem publicar a tag; vazia se estiver tudo certo. */
export function checkRelease(info: ReleaseInfo): string[] {
  const { tag, packageVersion, serverVersion, isPrivate, changelog } = info;
  const erros: string[] = [];

  if (tag !== `v${packageVersion}`) {
    erros.push(`A tag "${tag}" não corresponde à versão ${packageVersion} do package.json.`);
  }
  if (serverVersion !== packageVersion) {
    erros.push(
      `VERSION em src/server/create-server.ts (${serverVersion}) difere do package.json (${packageVersion}).`,
    );
  }
  if (isPrivate) {
    erros.push('package.json está com "private": true; remova apenas quando decidir publicar.');
  }
  if (!changelog.split(/\r?\n/).includes(`## ${packageVersion}`)) {
    erros.push(`CHANGELOG.md não tem a seção "## ${packageVersion}".`);
  }

  return erros;
}

function main(): void {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as {
    version: string;
    private?: boolean;
  };
  const erros = checkRelease({
    tag: process.argv[2] ?? '',
    packageVersion: pkg.version,
    serverVersion: VERSION,
    isPrivate: pkg.private === true,
    changelog: readFileSync('CHANGELOG.md', 'utf8'),
  });

  for (const erro of erros) console.error(`- ${erro}`);
  if (erros.length > 0) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
