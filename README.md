# MemeFlow - Rede Social de Memes 🎬

Uma rede social moderna para compartilhamento de vídeos e memes, construída com **React**, **TypeScript**, **Tailwind CSS** e **Supabase**.

## 🚀 Features

- ✅ **Autenticação** - Login e registro com suporte a reset de senha
- ✅ **Feed de Vídeos** - Scroll infinito com lazy loading de vídeos
- ✅ **Suporte a YouTube** - Aceita links do YouTube e vídeos diretos
- ✅ **Chat em Tempo Real** - Mensagens instantâneas com sincronização em tempo real
- ✅ **Editar e Deletar Mensagens** - Gerenciamento completo com sincronização entre usuários
- ✅ **Comentários Interativos** - Comente em posts e navegue para perfis de usuários
- ✅ **Perfis de Usuário** - Visualize posts, seguidores e informações de perfil
- ✅ **Tema Claro/Escuro** - Suporte completo a tema com CSS variables
- ✅ **Responsivo** - Design totalmente responsivo para mobile e desktop

## 🛠 Stack Tecnológico

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite 7.3.2** - Build tool rápido
- **Tailwind CSS** - Styling com @theme customizado
- **React Router** - Navegação
- **shadcn/ui** - Componentes de UI de alta qualidade
- **lucide-react** - Ícones

### Backend
- **Supabase PostgreSQL** - Banco de dados robusto
- **Supabase Auth** - Autenticação segura
- **Supabase Real-time** - Sincronização em tempo real de chats e mensagens
- **Row-Level Security (RLS)** - Segurança dos dados em nível de linha

## 📋 Pré-requisitos

- Node.js 16+
- npm ou yarn
- Conta no [Supabase](https://supabase.com)
- Git

## 🔧 Instalação

### 1. Clone o repositório
```bash
git clone https://github.com/seu-usuario/memeflow-video-sharing-app.git
cd memeflow-video-sharing-app
```

### 2. Instale as dependências
```bash
npm install
```

### 3. Configure as variáveis de ambiente
Crie um arquivo `.env.local` na raiz do projeto:

```env
VITE_SUPABASE_URL=sua_supabase_url_aqui
VITE_SUPABASE_ANON_KEY=sua_supabase_anon_key_aqui
```

**Para obter essas chaves:**
1. Vá para [Supabase Dashboard](https://supabase.com/dashboard)
2. Selecione seu projeto
3. Vá para **Settings** → **API**
4. Copie `Project URL` e `anon public key`

### 4. Configure o banco de dados
Execute os SQL migrations em [Supabase SQL Editor](https://supabase.com/dashboard):
- Abra `src/lib/database.sql` e execute o script no Supabase

### 5. Inicie o servidor de desenvolvimento
```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`

## 📦 Scripts Disponíveis

```bash
npm run dev      # Inicia servidor de desenvolvimento com HMR
npm run build    # Build otimizado para produção
npm run preview  # Visualiza o build de produção localmente
```

## 🌐 Estrutura de Pastas

```
src/
├── components/
│   ├── Auth.tsx          # Autenticação e login
│   ├── Chat.tsx          # Chat em tempo real com sync
│   ├── Comments.tsx      # Comentários de posts
│   ├── CreatePost.tsx    # Criação e edição de posts
│   ├── Feed.tsx          # Feed principal com lazy loading
│   ├── Layout.tsx        # Layout base da aplicação
│   ├── Profile.tsx       # Perfil de usuário
│   ├── ResetPassword.tsx # Recuperação de senha
│   └── ui/               # Componentes shadcn/ui
├── hooks/
│   ├── useAuth.tsx       # Context de autenticação
│   └── useTheme.tsx      # Context de tema
├── lib/
│   ├── supabase.ts       # Configuração e tipos Supabase
│   └── database.sql      # Migrations SQL
├── utils/
│   └── cn.ts             # Utilitários (cn para classes)
├── App.tsx               # Roteamento principal
├── main.tsx              # Entry point
└── index.css             # Estilos globais com tema CSS
```

## 🎨 Cores e Identidade Visual

- **Purple (Primary)**: `#7c3aed` - Cor principal
- **Pink (Accent)**: `#ec4899` - Destaque
- **Yellow (Highlight)**: `#facc15` - Highlights
- **Black**: `#020617` - Fundo escuro
- **White**: `#ffffff` - Fundo claro

## 📊 Estrutura do Banco de Dados

As tabelas principais com Row-Level Security habilitado:

- **profiles** - Dados de usuário (username, avatar, bio)
- **posts** - Posts com status (public/private/draft)
- **likes** - Curtidas em posts
- **comments** - Comentários em posts
- **follows** - Relacionamento de seguidores
- **chats** - Conversas entre usuários
- **messages** - Mensagens dos chats com suporte a edição e deleção

Todas as tabelas possuem RLS e triggers para contadores automáticos.

## 🔐 Segurança

- ✅ Row-Level Security (RLS) habilitado em todas as tabelas
- ✅ Autenticação com JWT via Supabase
- ✅ Variáveis de ambiente sensíveis em `.env.local` (não commitadas)
- ✅ Validação rigorosa de URLs do YouTube
- ✅ Sanitização de entrada de usuários

## 🚀 Deploy no Vercel

### Passo a passo:

1. **Push para GitHub**
   ```bash
   git add .
   git commit -m "Initial commit: MemeFlow app"
   git push origin main
   ```

2. **Conecte ao Vercel**
   - Vá para [Vercel](https://vercel.com)
   - Clique em "Add New" → "Project"
   - Selecione seu repositório GitHub

3. **Configure Variáveis de Ambiente**
   - No painel do Vercel, vá em Settings → Environment Variables
   - Adicione:
     ```
     VITE_SUPABASE_URL=sua_url
     VITE_SUPABASE_ANON_KEY=sua_chave
     ```

4. **Deploy**
   - Clique em "Deploy"
   - Após poucos minutos, seu app estará ao vivo!

## 📱 Responsividade

- Mobile-first design
- Otimizado para todos os tamanhos de tela
- Lazy loading de imagens e vídeos
- Performance otimizada com preload="none"

## 🎥 Formatos de Vídeo Suportados

### YouTube
- Links diretos: `https://www.youtube.com/watch?v=VIDEO_ID`
- Links curtos: `https://youtu.be/VIDEO_ID`

### Vídeos Diretos
- MP4, WebM, Ogg
- Upload direto de arquivos

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

MIT License - veja o arquivo LICENSE para mais detalhes.

## 📧 Suporte

Para dúvidas, sugestões ou para reportar bugs, abra uma Issue no repositório!

---

**Desenvolvido com ❤️ para a comunidade de memes**

*Última atualização: Junho 2026*
