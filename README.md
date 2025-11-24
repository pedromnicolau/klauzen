# 🏋️ Klauzen.IA

Aplicativo de treinos e dietas com IA para transformação pessoal inteligente.

## 🚀 Tecnologias

- **Next.js 14** - Framework React
- **TypeScript** - Tipagem estática
- **Prisma** - ORM para banco de dados
- **PostgreSQL** - Banco de dados
- **NextAuth.js** - Autenticação
- **Tailwind CSS** - Estilização
- **Resend** - Envio de emails
- **Stripe** - Pagamentos (em desenvolvimento)

## 📋 Pré-requisitos

- Node.js 18+ 
- PostgreSQL
- Yarn (gerenciador de pacotes)

## ⚙️ Configuração do Ambiente

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/klauzen.git
cd klauzen
```

### 2. Instale as dependências

```bash
yarn install
```

### 3. Configure as variáveis de ambiente

```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o arquivo .env com suas credenciais reais
# NUNCA commite este arquivo!
```

#### Variáveis obrigatórias:

- `DATABASE_URL` - URL de conexão do PostgreSQL
- `NEXTAUTH_SECRET` - Chave secreta para NextAuth (gere com `openssl rand -base64 32`)
- `NEXTAUTH_URL` - URL da aplicação (http://localhost:3000 para desenvolvimento)
- `RESEND_API_KEY` - Chave da API Resend para emails
- `ABACUSAI_API_KEY` - Chave da API Abacus.AI para LLM

### 4. Configure o banco de dados

```bash
# Execute as migrations
yarn prisma migrate dev

# Gere o Prisma Client
yarn prisma generate

# (Opcional) Popule com dados de exemplo
yarn prisma db seed
```

### 5. Execute o projeto

```bash
# Modo desenvolvimento
yarn dev

# Acesse: http://localhost:3000
```

## 🔒 Segurança

### ⚠️ IMPORTANTE: Arquivos que NUNCA devem ser commitados

- `.env` - Contém credenciais sensíveis
- `node_modules/` - Dependências (pesado)
- `.next/` - Build do Next.js
- Backups do banco de dados
- Logs com informações pessoais

### ✅ Antes de fazer push para o GitHub:

1. **Verifique o .gitignore**
   ```bash
   cat .gitignore
   ```

2. **Verifique o que será commitado**
   ```bash
   git status
   git diff
   ```

3. **NUNCA commite o arquivo .env**
   ```bash
   # Se acidentalmente adicionou o .env:
   git rm --cached .env
   git commit -m "Remove .env from tracking"
   ```

4. **Verifique o histórico** (se já commitou algo sensível)
   ```bash
   # Liste arquivos no último commit
   git show --name-only
   
   # Se encontrou .env no histórico, limpe-o:
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   ```

## 📦 Scripts Disponíveis

```bash
yarn dev          # Inicia servidor de desenvolvimento
yarn build        # Cria build de produção
yarn start        # Inicia servidor de produção
yarn lint         # Executa linter
yarn prisma:studio # Abre Prisma Studio (GUI do banco)
```

## 🗂️ Estrutura do Projeto

```
klauzen/
├── app/                    # App Router do Next.js
│   ├── (protected)/       # Rotas protegidas (requerem login)
│   ├── api/               # API Routes
│   └── auth/              # Páginas de autenticação
├── components/            # Componentes React reutilizáveis
├── lib/                   # Utilitários e configurações
├── prisma/                # Schema e migrations do Prisma
├── public/                # Arquivos estáticos
└── .env.example           # Exemplo de variáveis de ambiente
```

## 🤝 Contribuindo

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/MinhaFeature`)
3. Commit suas mudanças (`git commit -m 'Adiciona MinhaFeature'`)
4. Push para a branch (`git push origin feature/MinhaFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto é privado e proprietário.

## 📧 Contato

Para dúvidas ou suporte, entre em contato através do email do projeto.

---

**Desenvolvido com 💪 por Klauzen.IA**
