# Usando o MCP Brasil no Claude Code

## Adicionar o servidor

```bash
claude mcp add mcp-brasil -- npx -y mcp-brasil
```

Isso registra o servidor no escopo local do projeto atual. Para disponibilizá-lo em todos os projetos:

```bash
claude mcp add --scope user mcp-brasil -- npx -y mcp-brasil
```

## Verificar

```bash
claude mcp list
claude mcp get mcp-brasil
```

## Usando via transporte HTTP (self-hosted)

Se preferir rodar o servidor você mesmo (ex.: em um container) em vez de via `npx`:

```bash
MCP_TRANSPORT=http MCP_PORT=3000 npx mcp-brasil
```

E registre apontando para a URL:

```bash
claude mcp add --transport http mcp-brasil http://localhost:3000/mcp
```

## Exemplo de uso

Depois de registrado, basta pedir para o Claude usar a tool, por exemplo:

> "Consulte o CEP 01310-100 e me diga a cidade e o bairro"

> "Esse CNPJ 11.222.333/0001-81 é válido? Se sim, qual a razão social?"
