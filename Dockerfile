FROM node:20-alpine

WORKDIR /app

# Instalar dependências do sistema necessárias para better-sqlite3
RUN apk add --no-cache python3 make g++ build-base

# Copiar package.json
COPY package.json package-lock.json* ./

# Instalar dependências
RUN npm install --legacy-peer-deps

# Copiar código da aplicação
COPY . .

# Build da aplicação
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
