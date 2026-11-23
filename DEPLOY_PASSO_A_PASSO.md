# Publicar VIKOR no GitHub + Render + Vercel

Este guia parte do projeto com testes científicos já incluídos. O sistema **não** está publicado até que as três etapas sejam concluídas. Ao abrir a aplicação em produção, os dois domínios deverão ser públicos com HTTPS.

## 0. Verificar no Windows

1. Execute `INICIAR_VIKOR.bat` e confira que a aplicação local funciona.
2. Execute `VERIFICAR_ANTES_PUBLICAR.bat`: deve terminar com **[OK]**. O script roda testes Python e a compilação React.
3. Se houver erro, não publique até corrigir. Na primeira vez, `npm` requer internet para baixar dependências.

## 1. Subir o código para um repositório público GitHub

1. Entre em https://github.com/new com sua conta.
2. Crie o repositório **vikor-decision-support** com visibilidade **Public**, sem inicializar um README separado.
3. No novo repositório, siga a orientação **uploading an existing file**, ou, se você tiver Git instalado, abra um terminal **dentro da pasta `vikor-decision-support`** e execute:

   ```bash
   git init
   git add .
   git commit -m "VIKOR: sistema web e validação científica"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/vikor-decision-support.git
   git push -u origin main
   ```

   Substitua `SEU_USUARIO` pelo seu usuário GitHub. O `git push` pode pedir login no navegador; não compartilhe tokens. Se o Git indicar que falta nome/e-mail, configure-os no computador e repita o commit.

4. Confira se `README.md`, `backend/`, `frontend/`, `examples/`, `render.yaml` e `VALIDACAO_CIENTIFICA.md` aparecem online. `.gitignore` impede o envio de `.env`, `node_modules`, `.venv` e `dist`.
5. Na aba **Actions** do repositório, verifique os jobs **backend** e **frontend**. Se algum ficar vermelho, abra os logs antes do deploy.

## 2. Publicar o backend no Render

1. Abra https://dashboard.render.com/ e entre com GitHub.
2. Escolha **New > Blueprint**, selecione o repositório e permita que o Render leia `render.yaml`. Confirme a criação do serviço. Alternativamente crie **New > Web Service**, usando as configurações:

   - Root Directory: `backend`
   - Language: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health Check Path: `/api/health`

3. Quando terminar, abra `https://SEU_BACKEND.onrender.com/api/health`. Deverá retornar `{"status":"ok","method":"VIKOR"}`.
4. **Copie a URL real do backend**, sem `/api/health`, para configurar o frontend. A instância gratuita, quando oferecida, pode demorar mais para responder após períodos sem uso.

## 3. Publicar o frontend na Vercel

1. Abra https://vercel.com/new, entre com GitHub e importe o mesmo repositório.
2. Em **Root Directory**, selecione `frontend` (isso é essencial).
3. Confirme o framework Vite, **Build Command** `npm run build` e **Output Directory** `dist`.
4. Antes de clicar em Deploy, em **Environment Variables**, adicione:

   - Name: `VITE_API_URL`
   - Value: `https://SEU_BACKEND.onrender.com` **(URL real copiada do Render; não use localhost)**
   - Environment: Production (e Preview se for testar URLs de preview)

5. Clique em Deploy. Quando terminar, abra o domínio `https://...vercel.app` criado pela Vercel.
6. Se você usa domínio próprio no lugar de `*.vercel.app`, configure em Render > Environment a variável `CORS_ORIGINS=https://seu-dominio.com` e faça redeploy do backend.

**Atenção:** no Vite as variáveis `VITE_` são incorporadas durante o build. Se alterar `VITE_API_URL`, faça **Redeploy** na Vercel para valer a mudança.

## 4. Teste final obrigatório

1. Abra o frontend **publicado**, não o localhost.
2. Escolha **Carregar artigo científico** e **Calcular VIKOR**.
3. Confira se aparecem 7 alternativas e a solução **A1 · A2**, além da comparação científica da Tabela 7.
4. Teste a importação de `examples/tang_2026_matriz.csv`; ao importar, revise pesos e direções, porque arquivos CSV comuns não trazem esses metadados.
5. Teste exportar CSV e abrir o arquivo em um editor ou planilha.
6. Compartilhe os links GitHub, frontend Vercel, backend Render e artigo científico no README e nos slides da apresentação final.

## Diagnóstico rápido

| Problema | Causa provável | Correção |
|---|---|---|
| Site abre, mas cálculo não funciona | `VITE_API_URL` ausente/incorreta | Defina URL HTTPS do Render na Vercel e faça Redeploy |
| Erro de CORS | Domínio diferente de `*.vercel.app` | Adicione URL exata em `CORS_ORIGINS` no Render |
| API informa 404 | URL digitada incorretamente | Teste `/api/health` e `/docs` |
| Render falha ao iniciar | Root Directory ou Start Command | Revise `backend` e `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Vercel falha no build | Dependências ou TypeScript | Revise logs do job frontend na aba Actions |

**Referências técnicas:** https://render.com/docs/deploy-fastapi e https://vercel.com/docs/frameworks/frontend/vite
