# Login com Google da Comunidade Encaixada: o que configurar

Para o Muse (ou o Caio) ligar o login. Nenhum segredo vai neste arquivo, no repositório ou no chat.
Substitui o caminho antigo pelo Supabase (`login-google.html`), que não é mais usado na comunidade.

## Como funciona (fluxo escolhido)

- **Google Identity Services**, botão oficial "Fazer login com o Google" em português, no modo **popup**.
- O navegador recebe do Google um **ID token** e manda para o Worker do site (`/api/auth/google`).
- O Worker confere assinatura, emissor, audiência (client ID), validade, e-mail verificado e um nonce de uso único.
  A pessoa é identificada pelo `sub` da conta Google.
- A sessão fica num cookie assinado (`__Host-enc_sessao`), HttpOnly, Secure, SameSite=Lax, por 30 dias. Sem banco de dados.
- Escopos: só identidade básica (openid, e-mail, perfil). Nada de Drive, Gmail ou outro serviço.
- **Não usa client secret e não usa URL de redirecionamento.**

## 1. Google Cloud (console.cloud.google.com)

1. APIs e serviços > Tela de consentimento OAuth (Google Auth Platform > Branding):
   - Nome do app: **Comunidade Encaixada**
   - Página inicial: **https://encaixou.ia.br/**
   - Política de privacidade: **https://encaixou.ia.br/privacidade/** (seção da comunidade: `#comunidade`)
   - Termos de serviço: **deixar em branco** (o site ainda não tem página de termos; o campo é opcional)
   - Domínio autorizado: **encaixou.ia.br**
   - Escopos (Data access): só `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`
   - Público: Externo. Publicar o app (sair de "Teste") para qualquer conta Google entrar.
2. Credenciais > Criar credenciais > ID do cliente OAuth > tipo **Aplicativo da Web**:
   - Origens JavaScript autorizadas: **https://encaixou.ia.br** e **https://www.encaixou.ia.br** (os dois endereços servem o site hoje)
   - URIs de redirecionamento autorizados: **nenhum** (o fluxo é popup com ID token)
3. Copie só o **ID do cliente** (termina em `.apps.googleusercontent.com`). Ele é público. O "chave secreta do cliente" não é usado: não copie para lugar nenhum.

## 2. Cloudflare (dash.cloudflare.com, conta rumeyacriacao@gmail.com > Workers e Pages > o Worker do encaixou.ia.br)

O Google Cloud já foi feito pelo Muse em 17/12/2026 (projeto Encaixou, `encaixou-518013`). O client ID público
já está dentro do código do Worker, então no Cloudflare só faltam 2 coisas:

1. **Editar código:** substituir todo o código pelo conteúdo de `cloudflare/worker-encaixou.js` desta branch e clicar em **Implantar**.
2. **Settings > Variables and Secrets > Add:** tipo **Secret**, nome `SESSION_SECRET`, valor = texto aleatório com 32 caracteres ou mais.
   Gere num gerador de senha (por exemplo o do gerenciador de senhas, 48 caracteres) ou com `openssl rand -base64 48`
   num computador. Cole direto no Cloudflare: não mande no chat, não salve em arquivo. Ninguém precisa saber o valor.
3. Implantar de novo depois de salvar o segredo.

`GOOGLE_CLIENT_ID` como variável é opcional: só serve para trocar o client ID sem mexer no código.
Não há URL de redirecionamento e o client secret do Google não é usado em lugar nenhum.

## 3. Conferir

- `https://encaixou.ia.br/api/auth/config` deve mostrar `"configurado":true` e o client ID.
- Abrir `https://encaixou.ia.br/comunidade/app.html?secao=skills&menu=nv` numa aba anônima: aparece a entrada com
  "Comunidade Encaixada" e o botão do Google. Entrar com uma conta de teste: deve voltar direto para as Novidades,
  com nome e foto no menu. Recarregar mantém a sessão. "Sair da conta" volta para a entrada.
- Enquanto as duas configurações não existirem, a comunidade fica aberta e o menu mostra
  "login ainda não configurado" (sem botão de mentira).

## 4. Supabase novo, para entrar com e-mail e senha (decisão do Caio em 17/12/2026)

Projeto **separado do CRM**. Não mexer no projeto do CRM.

1. supabase.com > New project: nome `comunidade-encaixada`, região São Paulo (sa-east-1), plano Free.
   A senha do banco que o Supabase pede fica só com vocês: não mandar no chat.
2. Authentication > Sign In / Providers > **Email**: ligado, com **Confirm email** ligado.
   Senha mínima: 8 caracteres, exigindo letras e números.
3. Authentication > URL Configuration:
   - Site URL: **https://encaixou.ia.br/comunidade/app.html**
   - Redirect URLs: **https://encaixou.ia.br/comunidade/app.html** e **https://www.encaixou.ia.br/comunidade/app.html**
4. Authentication > Emails: deixar os modelos em português (confirmação e recuperação de senha).
   O envio padrão do Supabase serve para testar, com limite baixo de mensagens por hora. Para abrir para todo mundo, ligar um SMTP próprio depois.
5. Project Settings > API: copiar e mandar para o Claude só estas duas coisas, que são públicas:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / publishable key**
   Nunca mandar a `service_role` / secret key.
