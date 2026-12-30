import { describe, expect, it } from 'vitest';
import { checkRelease, type ReleaseInfo } from '../../scripts/check-release.js';

const valido: ReleaseInfo = {
  tag: 'v1.2.3',
  packageVersion: '1.2.3',
  serverVersion: '1.2.3',
  isPrivate: false,
  changelog: '# Changelog\n\n## 1.2.3\n\n- algo\n',
};

describe('checkRelease', () => {
  it('aprova uma release consistente', () => {
    expect(checkRelease(valido)).toEqual([]);
  });

  it('aceita CHANGELOG com quebra de linha CRLF', () => {
    expect(checkRelease({ ...valido, changelog: '## 1.2.3\r\n- algo\r\n' })).toEqual([]);
  });

  it.each([
    ['tag diferente da versão', { tag: 'v1.2.4' }, 'tag'],
    ['versão do servidor divergente', { serverVersion: '1.2.2' }, 'create-server'],
    ['pacote privado', { isPrivate: true }, 'private'],
    ['CHANGELOG sem a versão', { changelog: '## 1.2.30\n' }, 'CHANGELOG'],
  ])('reprova %s', (_caso, mudanca, trecho) => {
    const erros = checkRelease({ ...valido, ...mudanca });
    expect(erros).toHaveLength(1);
    expect(erros[0]).toContain(trecho);
  });
});
