# Comunidade Encaixada: login com e-mail e senha ou Google

Atualizado em 17/12/2026. Para o Muse ou o Caio seguirem no painel. Nada aqui pede segredo no chat.

## Como funciona agora

- As contas ficam no Supabase **Comunidade Encaixada** (`sizpkvkmihgcwdjkkhsd`, São Paulo). Ele é separado do CRM.
- O site fala direto com o Supabase, usando só dados públicos: a URL do projeto, a chave publishable e o client ID do Google.
- Quem protege os dados é o RLS do banco. Cada pessoa só enxerga os próprios Salvos.
- O Supabase guarda a senha com hash (bcrypt). Ele também manda os e-mails de confirmação e de senha nova, com link de uso único.
- O Google entra pelo botão oficial (ID token). Não precisa de client secret.
- **O Worker do Cloudflare não muda.** A versão com `/api/auth` e `SESSION_SECRET` foi descartada. Não é preciso colar Worker nem criar segredo no Cloudflare.
- **Login obrigatório:** vira obrigatório sozinho no momento em que o Google for ligado no Supabase (passo 2). A regra é `exigirLogin: 'google'` em `site-encaixou/comunidade/conta.js`, por decisão do Caio. Até lá, a comunidade fica aberta e o menu mostra "Entrar ou criar conta".

## 1. Banco: tabela de Salvos e "apagar minha conta" (obrigatório)

1. Abra supabase.com e entre no projeto **Comunidade Encaixada**. Confira o nome no topo: não pode ser o projeto do CRM.
2. No menu da esquerda, abra **SQL Editor** e toque em **New query**.
3. Copie todo o arquivo `comunidade-supabase/schema.sql` do repositório e cole.
4. Toque em **Run**. Tem que aparecer "Success. No rows returned".

Enquanto isso não for feito:
- os Salvos continuam funcionando, mas só no aparelho;
- o botão "Apagar minha conta" avisa que não deu e indica o WhatsApp.

## 2. Google (para o botão "Continuar com o Google" aparecer)

1. Abra **Authentication > Sign In / Providers > Google** e ligue **Enable Sign in with Google**.
2. Em **Client IDs**, cole o client ID público:
   `138976604361-lnk0gjt3r30p3ir7spju5061sk7pd1q5.apps.googleusercontent.com`
3. Deixe **Skip nonce checks** desligado. O site manda o nonce certo.
4. **Client Secret:** deixe em branco se o painel aceitar salvar assim. O fluxo usado (ID token) não precisa dele.
   - Se o painel não deixar salvar sem ele, o segredo vai direto do console do Google (projeto Encaixou, Clients, o client web) para esse campo do Supabase.
   - Nunca cole o segredo no chat, no repositório ou em relatório.
5. Toque em **Save**.

O site percebe sozinho quando o Google está ligado: o botão aparece na tela de entrada sem precisar mexer no código. Até lá, a tela mostra "Entrar com Google está em configuração".

## 3. E-mail (feito em 17/12/2026)

O Resend gratuito está ligado como SMTP do Supabase, com o remetente `comunidade@encaixou.ia.br` e o domínio verificado. Ele foi testado ponta a ponta pelo Muse.
- Limite do plano grátis: 3.000 e-mails por mês e 100 por dia. Só pensar em pagar quando chegar perto disso.
- Em **Authentication > Rate Limits**, confira se o limite de e-mails por hora do Supabase não está abaixo do que o Resend aguenta. Um valor como 30 por hora já basta para começar.

## 4. Modelos de e-mail em português (colar no painel)

O Supabase só deixa trocar os modelos pelo painel ou com uma chave de administrador, que não usamos. Por isso a troca é feita à mão, uma vez.

1. Abra **Authentication > Emails > Templates**.
2. Para cada linha da tabela abaixo:
   - escolha o template no painel;
   - troque o **Subject** pelo assunto da tabela;
   - em **Message body**, apague tudo e cole o arquivo inteiro (o link "copiar" abre o texto puro; selecione tudo e copie);
   - toque em **Save**.

| Template no painel | Assunto (Subject) | Arquivo para colar |
|---|---|---|
| Invite user | Seu convite para a Comunidade Encaixada | [convite.html](https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/comunidade-supabase/emails/convite.html) |
| Confirm sign up | Confirme seu e-mail na Comunidade Encaixada | [confirmar-cadastro.html](https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/comunidade-supabase/emails/confirmar-cadastro.html) |
| Reset password | Crie uma senha nova na Comunidade Encaixada | [recuperar-senha.html](https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/comunidade-supabase/emails/recuperar-senha.html) |
| Change email address | Confirme o novo e-mail da Comunidade Encaixada | [mudar-email.html](https://raw.githubusercontent.com/Rumeyart/Master/claude/rumeyarte-criacao-site-q2qe4c/comunidade-supabase/emails/mudar-email.html) |

- Os quatro usam `{{ .ConfirmationURL }}`, a variável padrão do Supabase. Não troque por outra.
- Convite feito pelo painel: o link cai na página inicial (é o Site URL), e o site leva a pessoa sozinho para a comunidade, onde ela cria a senha.
- Para conferir: mande um convite de teste para o seu e-mail. O assunto tem que vir em português e o botão laranja "Aceitar o convite" tem que abrir a comunidade pedindo para criar a senha.

## 5. Regras de senha e segurança (Authentication > Sign In / Providers > Email)

- **Confirm email:** ligado (já está).
- **Minimum password length:** 8.
- **Password requirements:** "Letters and digits".
- **Secure email change:** ligado.
- Em **Authentication > Rate Limits**, deixe os limites de login e de verificação nos padrões ou mais baixos.

## 6. Limpeza do teste

No teste ao vivo de 17/12/2026 foi criada uma conta de teste, nunca confirmada:
`teste.claude.1797522590@encaixou.ia.br`

Abra **Authentication > Users**, procure `teste.claude` e apague essa conta.

## 7. Conferir

1. Abra https://encaixou.ia.br/comunidade/app.html e toque em **Entrar ou criar conta**.
2. Crie uma conta com um e-mail seu, confirme pelo link e entre.
3. Marque uma estrela. Saia, entre de novo em outro aparelho e veja se o Salvo está lá.
4. Faça "Esqueci minha senha", troque a senha e entre com a senha nova.
5. Com o Google ligado, use "Continuar com o Google" com o mesmo e-mail. A conta tem que ser a mesma, com os mesmos Salvos.
6. Ao ligar o Google, recarregue a comunidade numa janela anônima: a tela de entrada tem que aparecer antes de qualquer conteúdo.
