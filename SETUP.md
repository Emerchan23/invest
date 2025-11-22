# InvestHub - Setup Completo

## Arquitetura do Sistema

InvestHub é um sistema fullstack de controle de investimentos com:
- **Frontend**: Next.js 16 com React 19.2
- **Backend**: Node.js com Next.js API Routes
- **Banco de Dados**: SQLite com persistência em volume externo
- **Autenticação**: Sessões via cookies HTTP-only

## Estrutura de Pastas

\`\`\`
investhub/
├── my-v0-project/                 # Aplicação Next.js
│   ├── app/
│   │   ├── api/                  # Rotas da API backend
│   │   │   ├── auth/            # Autenticação
│   │   │   ├── assets/          # Gerenciamento de ativos
│   │   │   ├── operations/      # Operações de compra/venda
│   │   │   └── backup/          # Import/Export de dados
│   │   ├── layout.tsx
│   │   ├── page.tsx             # Dashboard
│   │   ├── login/
│   │   ├── new-operation/
│   │   ├── portfolio/
│   │   ├── analytics/
│   │   ├── reports/
│   │   ├── recommendations/
│   │   ├── settings/
│   │   └── globals.css
│   ├── components/
│   ├── lib/
│   │   ├── db.ts               # Inicialização SQLite
│   │   ├── auth.ts             # Funções de autenticação
│   │   ├── api-client.ts       # Cliente das APIs
│   │   └── ...
│   ├── providers/
│   │   └── auth-provider.tsx   # Context de autenticação
│   ├── package.json
│   └── ...
├── database/                      # Volume externo (IMPORTANTE!)
│   └── investhub.db             # Arquivo SQLite
└── Dockerfile
\`\`\`

## Instalação Local

### Pré-requisitos
- Node.js 20+
- npm ou yarn

### Passos

1. **Navegar até a pasta do projeto:**
\`\`\`bash
cd my-v0-project
\`\`\`

2. **Instalar dependências:**
\`\`\`bash
npm install
\`\`\`

3. **Executar em desenvolvimento:**
\`\`\`bash
npm run dev
\`\`\`

O servidor será iniciado em `http://localhost:3000`

4. **Registrar um novo usuário:**
- Vá para http://localhost:3000/login
- Clique em "Registre-se agora"
- Preencha email e senha
- Clique em "Criar Conta"

5. **Fazer login:**
- Use o email e senha cadastrados

## Banco de Dados SQLite

### Localização Importante
O banco de dados está em `../database/investhub.db` **fora da pasta da aplicação**.

Isso é importante para:
- **Docker**: Facilita montar como volume externo
- **Persistência**: Dados permanecem mesmo removendo container
- **Backup**: Fácil fazer backup do arquivo `.db`

### Tabelas Principais

1. **users** - Usuários do sistema
   - id, email (único), password (hash SHA256), created_at

2. **sessions** - Sessões ativas
   - id (token), user_id, created_at, expires_at

3. **assets** - Ativos de investimento
   - id, user_id, name, symbol, category, current_price, currency

4. **operations** - Compras e vendas
   - id, user_id, asset_id, type (buy/sell), quantity, unit_price, total, broker, operation_date, notes

5. **recommendations** - Recomendações de investimento
   - id, user_id, asset_id, type (buy/sell), reason, suggested_quantity, suggested_price

6. **backups** - Histórico de backups
   - id, user_id, backup_data (JSON), created_at

## APIs Disponíveis

### Autenticação
- `POST /api/auth/register` - Registrar novo usuário
- `POST /api/auth/login` - Fazer login  
- `POST /api/auth/logout` - Fazer logout
- `GET /api/auth/me` - Obter usuário autenticado

### Ativos
- `GET /api/assets` - Listar ativos do usuário
- `POST /api/assets` - Criar novo ativo

### Operações
- `GET /api/operations` - Listar operações
- `POST /api/operations` - Registrar nova operação

### Backup
- `GET /api/backup/export` - Exportar dados em JSON
- `POST /api/backup/import` - Importar dados de JSON

## Build para Produção

\`\`\`bash
npm run build
npm run start
\`\`\`

## Docker

### Build da imagem
\`\`\`bash
docker build -t investhub .
\`\`\`

### Executar com Docker Compose
\`\`\`bash
docker-compose up -d
\`\`\`

A aplicação estará disponível em `http://localhost:3000`

O banco de dados SQLite será armazenado em `./database/investhub.db` na pasta host.

## Variáveis de Ambiente

\`\`\`
DATABASE_PATH=/database       # Caminho do banco de dados (Linux/Docker)
NODE_ENV=development          # development ou production
\`\`\`

## Segurança

- Senhas são hashidas com SHA256 (considerar usar bcrypt em produção)
- Sessões expiram em 30 dias
- Cookies são HTTP-only e Secure (https em produção)
- Cada usuário vê apenas seus dados (isolamento por user_id)

## Troubleshooting

### "Erro ao conectar ao banco de dados"
- Verifique se a pasta `../database/` existe
- Verifique permissões de escrita na pasta

### "Email já cadastrado"
- O email já existe no banco de dados
- Use outro email ou faça login com as credenciais existentes

### "Sessão expirada"
- Sua sessão expirou após 30 dias
- Faça login novamente

## Próximas Melhorias

- [ ] Implementar bcrypt para hashing de senhas
- [ ] Adicionar 2FA (autenticação de dois fatores)
- [ ] Implementar refresh tokens
- [ ] Adicionar rate limiting nas APIs
- [ ] Cache de dados com Redis
- [ ] Testes automatizados
- [ ] CI/CD pipeline

## Suporte

Para problemas, verifique:
1. Se o servidor está rodando (`npm run dev`)
2. Se o banco de dados existe e tem permissões
3. Logs do console do navegador (F12)
4. Logs do servidor (terminal)
