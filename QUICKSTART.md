# InvestHub - Guia Rápido

## Iniciando o Sistema

### 1. Instalação
\`\`\`bash
npm install
npm run dev
\`\`\`

O servidor será iniciado em `http://localhost:3000`

### 2. Primeira Execução
Na primeira vez que abrir a aplicação, o banco de dados SQLite será criado automaticamente em `../database/investhub.db` com dados demo.

### 3. Fazer Login com Dados Demo

Na página de login, você verá as credenciais de demo exibidas:

**Email:** `demo@test.com`
**Senha:** `senha123`

### 4. Dados Reais Incluídos no Demo

O sistema vem com dados reais de investimento:

#### Ativos
- Apple (AAPL) - Ação
- Bitcoin (BTC) - Criptomoeda
- Ethereum (ETH) - Criptomoeda
- Vale S/A (VALE3) - Ação BR
- Petrobras (PETR4) - Ação BR
- Tesouro SELIC - Tesouro Direto

#### Operações Registradas
- 10 ações AAPL compradas a R$ 150,00
- 5 ações AAPL compradas a R$ 170,00
- 0.5 BTC comprado a R$ 40.000,00
- 100 ações VALE3 compradas a R$ 55,00
- 50 ações VALE3 compradas a R$ 56,50
- 1.5 ETH comprado a R$ 2.200,00
- 200 ações PETR4 compradas a R$ 28,00
- 1.000 SELIC comprados

### 5. Explorar o Sistema

Após fazer login, você terá acesso a:

- **Dashboard** - Visão geral com análise de ganhos/perdas
- **Carteira** - Detalhes de cada ativo
- **Operações** - Registrar novas compras/vendas
- **Análise** - Gráficos de performance
- **Recomendações** - Sistema inteligente DCA
- **Relatórios** - Filtros avançados
- **Configurações** - Backup e importação de dados

### 6. Criar Nova Conta

Para criar sua própria conta:
1. Na página de login, clique em "Registre-se agora"
2. Preencha um email e senha
3. Clique em "Criar Conta"
4. Você será redirecionado automaticamente para o dashboard

### 7. Localização do Banco de Dados

O banco de dados SQLite fica em:
\`\`\`
../database/investhub.db
\`\`\`

Isso está FORA da pasta do projeto, o que permite:
- Usar como volume externo no Docker
- Fazer backup facilmente
- Persistir dados mesmo limpando o projeto

### 8. Variáveis de Ambiente

O arquivo `.env.local` contém:
\`\`\`
DATABASE_PATH=../database
NODE_ENV=development
\`\`\`

Para produção ou Docker, altere `NODE_ENV=production` e configure `DATABASE_PATH` conforme necessário.

### 9. Troubleshooting

**"Email ou senha incorretos"**
- Use: `demo@test.com` / `senha123`
- Ou registre uma nova conta

**"Erro ao conectar ao banco de dados"**
- Verifique se a pasta `../database/` existe e tem permissões de escrita
- Verifique o `DATABASE_PATH` em `.env.local`

**"Dados não aparecem"**
- Recarregue a página (F5)
- Verifique no console (F12) se há erros
- Verifique os logs do servidor

## Próximos Passos

1. Registre seus próprios ativos
2. Registre suas operações reais
3. Acompanhe performance da carteira
4. Use recomendações para otimizar preço médio
5. Faça backup regular dos seus dados

## Suporte

Para problemas:
1. Verifique os logs no console (F12)
2. Verifique os logs do servidor (npm run dev)
3. Confirme que banco de dados está acessível
