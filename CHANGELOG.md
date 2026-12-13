# Changelog

## 0.2.1

- **Licença alterada de MIT para proprietária (todos os direitos reservados)**; pacote marcado `private: true` para nunca ser publicado por engano.
- Segurança/robustez: rate limiter (já existente) passou a ser efetivamente usado em toda chamada HTTP; limites de tamanho (`.max()`) em schemas de entrada; validação de formato no resource `brasil://uf/{sigla}`; limite de 1 MiB no corpo de requisições HTTP (413 acima disso); erros 4xx deixaram de gerar retry inútil.
- Corrigido crash real ao consultar UF inexistente (`brasil://uf/XX`): o IBGE responde HTTP 200 com corpo vazio, não 404.
- `Cache.getOrLoad` agora deduplica chamadas concorrentes para a mesma chave.
- Formatação padronizada com Prettier em todo o projeto (`npm run format`/`format:check`).
- README reescrito com descrição completa do projeto, arquitetura, postura de segurança e estratégia de testes.

## 0.2.0

- Tools: `consultar_cep` (fallback ViaCEP → BrasilAPI), `consultar_cnpj`, `listar_bancos`, `consultar_banco`, `feriados`, `consultar_municipios`, `buscar_ddd`.
- Resource `brasil://uf/{sigla}` via IBGE.
- Infra: HTTP com retry e timeout (`p-retry`), cache LRU com TTL por tool, rate limiter (token bucket) por provider.
- Transporte `streamable HTTP`, além do `stdio`.
- Testes de integração com MSW mockando ViaCEP, BrasilAPI e IBGE; testes de contrato via `InMemoryTransport`.
- Cobertura de testes ≥ 90%.

## 0.1.0

- Scaffold do projeto (TypeScript, tsup, vitest, eslint).
- Transporte `stdio` com o SDK oficial do MCP.
- Tool `validar_documento` (CPF/CNPJ, offline).
