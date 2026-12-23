# Avisos de terceiros (Comunidade Encaixada)

Este diretório contém bibliotecas e componentes de terceiros copiados localmente para o repositório (sem uso de CDN em produção), com seus respectivos avisos e registros de origem.

## 1. Zerowing `liquid/glass`
- Arquivo: `site-encaixou/comunidade/vendor/liquid-glass.js`
- Licença: MIT License
- Arquivo de licença: `site-encaixou/comunidade/vendor/LICENSE-liquid-glass.txt`
- Origem: https://github.com/MuhammadaliMS/liquid-glass (site: https://zerowing.in/glass/)
- Autor / Copyright: Copyright (c) 2026 zerowing
- Uso na Comunidade Encaixada: painel flutuante da barra lateral (`<liquid-glass>`) com fallback fosco em CSS quando WebGL não estiver disponível e pausa automática com `prefers-reduced-motion`.

## 2. Zerowing Prism (9 Smoked Optical Glass Micro-Interactions)
- Arquivos (copiados sem alteração do pacote oficial para download):
  - `site-encaixou/comunidade/vendor/prism/goo-engine.js`
  - `site-encaixou/comunidade/vendor/prism/copy.js`
  - `site-encaixou/comunidade/vendor/prism/share.js`
  - `site-encaixou/comunidade/vendor/prism/search.js`
  - `site-encaixou/comunidade/vendor/prism/mode.js`
- Origem: https://zerowing.in/prism/ (pacote oficial: https://zerowing.in/prism/dl/prism.zip)
- Autor: ZeroWing (`zerowing.in`)
- Licença: o pacote `prism.zip` publicado pelos criadores para download não inclui um arquivo `LICENSE` separado. Integrado localmente mediante autorização expressa do Caio em 22/12/2026.
- Adaptação: os arquivos em `vendor/prism/` permanecem intactos; rótulos em português, acessibilidade, `prefers-reduced-motion` e integração com dados e callbacks reais da comunidade ficam em `site-encaixou/comunidade/prism-encaixou.js`.
- Uso na Comunidade Encaixada: Theme Switch (`<encaixada-theme>` estendendo `PillMode`), Live Search (`<encaixada-search>` estendendo `PillSearch`), Liquid Copy (`<encaixada-copy>` estendendo `PillCopy`) e Share Bloom (`<encaixada-share>` estendendo `PillShare`).

## 3. `@supabase/supabase-js` (v2.120.1)
- Arquivo: `site-encaixou/comunidade/vendor/supabase-2.120.1.js`
- Licença: MIT License
- Arquivo de licença: `site-encaixou/comunidade/vendor/LICENSE-supabase-js.txt`
- Origem: https://github.com/supabase/supabase-js

## 4. GitHub Octicons (`mark-github`)
- Uso: traço SVG inline em `site-encaixou/comunidade/app.js`
- Licença: MIT License
- Origem: https://github.com/primer/octicons

## 5. Logotipos oficiais de marcas (Atualizações)
- Arquivos (guardados localmente sem alteração de traço):
  - `site-encaixou/comunidade/img/marcas/claude.svg` (Claude / Anthropic; origem: Simple Icons `cdn.simpleicons.org/claude`, CC0 1.0)
  - `site-encaixou/comunidade/img/marcas/google.svg` (Google; origem: Simple Icons `cdn.simpleicons.org/google`, CC0 1.0)
  - `site-encaixou/comunidade/img/marcas/googlegemini.svg` (Google Gemini; origem: Simple Icons `cdn.simpleicons.org/googlegemini`, CC0 1.0)
  - `site-encaixou/comunidade/img/marcas/bigcommerce.svg` (BigCommerce; origem: Simple Icons `cdn.simpleicons.org/bigcommerce`, CC0 1.0)
  - `site-encaixou/comunidade/img/marcas/chatgpt.svg` (ChatGPT / OpenAI; origem: Wikimedia Commons `File:ChatGPT_logo.svg`, marca oficial da OpenAI)
- Uso na Comunidade Encaixada: exibidos no topo dos cards em Atualizações ao lado do selo quando a atualização envolve a respectiva marca.

## Referências de comportamento (sem código copiado)
- Charles liquid glass (`LemonFace0309/charles-skills`): sem licença expressa na página. Apenas o conceito de Frost Veil aplicado em CSS próprio para painéis sobre conteúdo.
- MC2 UI (`https://mc2-ui.vercel.app/`): sem licença expressa na página. Apenas referência de hierarquia de cards essenciais reconstruída em HTML/CSS próprio com dados reais.
