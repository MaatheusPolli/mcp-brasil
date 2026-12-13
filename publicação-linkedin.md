# Post para LinkedIn — MCP Brasil

> Rascunho pronto para copiar e colar. Ajuste o tom conforme sua voz, preencha o link do código e publique.

---

🇧🇷 Seu agente de IA sabe validar um CPF? Consultar um CEP? Saber se um CNPJ está ativo?

Por padrão, não. Um LLM não tem acesso nativo a nenhum dado de referência do Brasil — e isso é um problema real para quem quer usar IA em fluxos de cadastro, cobrança, atendimento ou qualquer integração com o dia a dia de um negócio brasileiro.

Foi por isso que construí o **MCP Brasil**: um servidor MCP (Model Context Protocol — o protocolo aberto que o Claude e outros agentes de IA usam para se conectar a ferramentas e dados externos) que dá a qualquer assistente de IA acesso a:

📮 CEP → endereço completo (com fallback entre duas APIs, pra nunca falhar à toa)
🏢 CNPJ → razão social, situação cadastral, sócios, porte
✅ Validação de CPF/CNPJ (dígito verificador), 100% offline
🏦 Bancos brasileiros (código COMPE, ISPB)
📅 Feriados nacionais de qualquer ano
🗺️ Municípios por UF, com código IBGE
📞 DDD → estado e cidades atendidas

Basta um comando (`npx mcp-brasil`) e o Claude Desktop, Claude Code ou qualquer outro cliente MCP passa a "enxergar" esses dados.

**O que teve mais atenção no desenvolvimento**, além das tools em si:

→ Cache com TTL por tipo de dado (CEP muda pouco, feriado nem muda) e deduplicação de chamadas concorrentes
→ Rate limiting por provedor, pra não abusar de APIs públicas e gratuitas
→ Fallback entre providers quando um cai
→ Tratamento cuidadoso de erro — as APIs públicas brasileiras não são consistentes entre si (uma responde 404, outra 400, outra 200 com corpo vazio pro mesmo tipo de "não encontrado"), e isso só aparece testando contra a API de verdade, não só com mocks
→ Suíte de testes em 3 camadas (unitário, integração, e2e) com cobertura de 100%

Stack: TypeScript, Zod, o SDK oficial do MCP, Vitest + MSW pros testes.

🔗 Link Código: _[cole aqui o link do repositório no GitHub]_

Se você trabalha com IA aplicada a produtos brasileiros — varejo, fiscal, atendimento — bora trocar ideia nos comentários. 👇

#MCP #ModelContextProtocol #IA #TypeScript #Claude #DesenvolvimentoDeSoftware #Node #OpenSource

---

## Notas para quando for publicar

- **Link do código**: preencha assim que o repositório estiver no ar no GitHub.
- **Link para testes / demo hospedada**: não incluído de propósito. Este projeto roda como processo local (`npx mcp-brasil`, iniciado pelo próprio cliente MCP) ou, no caso do transporte HTTP, precisaria de um host que rode processos Node (Railway, Render, Fly.io, um VPS) — **GitHub Pages não serve para isso**, pois só hospeda arquivos estáticos. Se quiser oferecer uma demo ao vivo no futuro, hospede o transporte HTTP em um desses serviços e adicione o link aqui.
- **Atenção à licença**: o repositório está sob licença proprietária (todos os direitos reservados — ver `LICENSE`), não é open source. Se o post for convidar as pessoas a "usar" o projeto livremente, isso conflita com os termos atuais da licença; ajuste a chamada para deixar claro que é uma peça de portfólio para consulta, ou revise a licença antes de publicar, para que a mensagem do post não prometa algo que a licença não permite.
