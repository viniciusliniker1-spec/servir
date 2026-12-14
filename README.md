# Servir

Escalas de voluntários para igrejas, como PWA (instala no celular pelo navegador).

- Escala automática com rodízio justo, indisponibilidades e conflitos de horário
- Confirmação, troca assistida e chat por escala
- Setlist com capas puxadas dos links do Spotify/YouTube, cronograma, dress code e presença
- Avisos pelo WhatsApp, aniversariantes, ranking de pontos e felicitômetro
- Relatórios (confirmação, presença, recusas, antecedência) com exportação CSV
- Contas por e-mail/senha (ou Google), igrejas com código de convite e sincronização em tempo real

## Como funciona

Site estático (HTML/CSS/JS, sem build) + [Supabase](https://supabase.com) no plano gratuito:

| Parte | Onde |
|---|---|
| Contas e login | Supabase Auth |
| Dados (escalas, pessoas, músicas…) | tabela `docs` (um JSON por item), separada por igreja com Row Level Security |
| Igrejas e membros | tabelas `churches` e `members`; funções `create_church`, `join_church`, `new_invite_code` |
| Capas enviadas | bucket público `covers` do Supabase Storage |
| Tempo real | Supabase Realtime |

A chave em `app.js` é a chave **publicável** do Supabase: pode ficar no código. A segurança vem das regras de RLS no banco.

## Publicar

Qualquer hospedagem estática com HTTPS serve (GitHub Pages, Vercel, Netlify). No GitHub Pages:
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.

Depois, no painel do Supabase → Authentication → URL Configuration, coloque o endereço publicado em **Site URL** e em **Redirect URLs**.

## Rodar localmente

```
python3 -m http.server 8080
```
e abra http://localhost:8080 (o login funciona em localhost se ele estiver nas Redirect URLs).

## Função `conta` (Supabase Edge Function)

O código fica em `supabase/functions/conta/index.ts` e já está publicado no projeto.

- **Cadastro:** cria a conta já confirmada. O Supabase não precisa mandar e-mail de confirmação, então não esbarra no limite de e-mails do plano grátis.
- **Senha provisória:** um líder gera uma senha nova para um voluntário da própria igreja e manda pelo WhatsApp. Não funciona com outros líderes nem com quem participa de outra igreja.
