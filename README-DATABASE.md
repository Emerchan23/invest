# InvestHub - Backend com SQLite

## Estrutura de Pastas

\`\`\`
project-root/
├── my-v0-project/          # Código da aplicação Next.js
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── providers/
│   └── ...
└── database/               # Banco de dados SQLite (VOLUME EXTERNO)
    └── investhub.db        # Arquivo do banco de dados
\`\`\`

## Importante: Banco de Dados Externo

O banco de dados SQLite está em uma pasta **separada** da aplicação propositalmente:

1. **Para Docker**: O `database/` será montado como volume externo
2. **Para Persistência**: Dados permanecem mesmo se container for removido
3. **Para Backup**: Fácil de fazer backup do arquivo `.db`

## APIs Disponíveis

### Autenticação
- `POST /api/auth/register` - Registrar novo usuário
- `POST /api/auth/login` - Fazer login
- `POST /api/auth/logout` - Fazer logout
- `GET /api/auth/me` - Obter usuário atual

### Ativos
- `GET /api/assets` - Listar ativos do usuário
- `POST /api/assets` - Criar novo ativo

### Operações
- `GET /api/operations` - Listar operações
- `POST /api/operations` - Registrar nova operação

### Backup
- `GET /api/backup/export` - Exportar dados para JSON
- `POST /api/backup/import` - Importar dados de JSON

## Tabelas do Banco de Dados

1. **users** - Usuários do sistema
2. **sessions** - Sessões ativas
3. **assets** - Ativos (ações, cripto, títulos, etc)
4. **operations** - Operações de compra/venda
5. **recommendations** - Recomendações de investimento
6. **backups** - Histórico de backups

## Como Usar

\`\`\`bash
npm install
npm run dev
\`\`\`

O banco de dados será criado automaticamente na pasta `../database/investhub.db`
