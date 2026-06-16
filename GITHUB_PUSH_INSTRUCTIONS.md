## 🚀 INSTRUÇÕES PARA FAZER PUSH PARA GITHUB

### 📝 Pré-requisitos:
- Conta no GitHub (https://github.com)
- Git instalado e configurado
- SSH key ou Personal Access Token configurado

---

### ✅ PASSO 1: Criar repositório no GitHub

1. Vá para https://github.com/new
2. Preenchche os dados:
   - Repository name: `memeflow-video-sharing-app`
   - Description: `Uma rede social moderna para compartilhamento de vídeos e memes - React + Supabase`
   - Visibility: **Public** (ou Private se preferir)
3. Clique em "Create repository"
4. **Não inicialize com README, .gitignore ou license** (já temos)

---

### 📤 PASSO 2: Fazer Push para GitHub

Copie e execute os comandos abaixo no terminal (já está pronto):

```bash
cd "c:\Users\DS 2\Downloads\memeflow-video-sharing-app"

# Renomear branch master para main (opcional, mas recomendado)
git branch -M main

# Adicionar remote (substitua USUARIO pelo seu usuário GitHub)
git remote add origin https://github.com/USUARIO/memeflow-video-sharing-app.git

# Fazer push do código
git push -u origin main
```

**OU usando SSH (se tiver configurado):**

```bash
git remote add origin git@github.com:USUARIO/memeflow-video-sharing-app.git
git push -u origin main
```

---

### 🔑 CONFIGURAR SSH KEY (Opcional - mais seguro):

Se não tiver SSH configurado, use a opção HTTPS acima.

Para configurar SSH:
1. Abra GitHub Settings → SSH and GPG keys
2. Clique "New SSH key"
3. Cole sua chave pública do Git
4. Salve

---

### 📋 PASSO 3: Verificar no GitHub

1. Vá para https://github.com/seu-usuario/memeflow-video-sharing-app
2. Verifique se todos os arquivos estão lá
3. O README deve estar formatado bonito

---

### 🎯 PASSO 4: Configurar Deploy no Vercel (Opcional)

1. Vá para https://vercel.com/new
2. Clique em "Import Git Repository"
3. Selecione "GitHub" e autorize
4. Selecione o repositório `memeflow-video-sharing-app`
5. Configure Environment Variables:
   ```
   VITE_SUPABASE_URL=sua_url
   VITE_SUPABASE_ANON_KEY=sua_chave
   ```
6. Clique "Deploy"
7. Pronto! Seu app estará em: https://memeflow-seu-nome.vercel.app

---

### 💾 Commits futuros são simples:

```bash
# Fazer mudanças nos arquivos...

# Adicionar mudanças
git add .

# Fazer commit
git commit -m "Descrição da mudança"

# Fazer push
git push
```

---

### 🎨 Dicas para bons commits:

```bash
# ✅ BOM:
git commit -m "Add real-time message deletion sync"
git commit -m "Fix chat layout overflow issue"
git commit -m "Implement YouTube video support"

# ❌ RUIM:
git commit -m "fix stuff"
git commit -m "changes"
```

---

### 📊 Comandos úteis:

```bash
# Ver status
git status

# Ver histórico de commits
git log --oneline

# Ver branch atual
git branch -a

# Criar nova branch para features
git checkout -b feature/nome-da-feature
git push -u origin feature/nome-da-feature
```

---

**Pronto! Seu projeto está no GitHub! 🎉**

Para mais informações, consulte: https://docs.github.com/en/get-started
