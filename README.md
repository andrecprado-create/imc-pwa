# Calculadora de IMC — PWA

Atividade **Modelos de distribuição** da disciplina Intelligent Web Development (Aula 01, prof. Emilio Murta Resende).

> Escolha uma das abordagens apresentadas, e implemente através de um framework web (ou nenhum) a sua escolha. Explique a abordagem.

**App publicado:** <https://imc-pwa.netlify.app>. Abra no celular e use "Instalar app" ou "Adicionar à tela inicial".

**Abordagem escolhida:** Progressive Web App (PWA), implementada **sem framework**: HTML, CSS e JavaScript puros, para deixar visível cada peça do modelo. O exemplo junta o desafio do IMC da mesma aula: o cálculo é feito por uma API no back-end.

## A abordagem: o que é uma PWA

Uma PWA é uma **SPA que usa recursos do navegador para se comportar como um aplicativo**: abre rápido, funciona sem internet e pode ser instalada na tela inicial, sem loja de aplicativos. Ela se apoia em três peças:

1. **SPA (Single Page Application).** O servidor entrega uma vez só arquivos estáticos (HTML, CSS e JS). Depois disso, o JavaScript troca as telas no próprio navegador e busca os dados dinâmicos em serviços web, com REST e JSON. A página não é recarregada.
2. **Service worker.** É um script que o navegador executa em segundo plano, entre a página e a rede. Ele intercepta as requisições e decide se a resposta vem do cache ou da rede. É ele que faz o app abrir sem internet.
3. **Web App Manifest.** É um arquivo JSON com nome, ícones, cores e modo de exibição. Com ele, o navegador oferece "Instalar app", e o app abre em janela própria, sem a barra do navegador.

A PWA também exige **HTTPS**, porque o service worker controla todo o tráfego da página. `localhost` é a exceção, para desenvolvimento.

### Comparação com os outros modelos da aula

* **SSR:** o servidor monta o HTML a cada requisição. Na PWA, o servidor só entrega arquivos estáticos e a API.
* **SSG:** as páginas são geradas antes e distribuídas em CDN. A PWA também é distribuída como arquivos estáticos, mas o conteúdo dinâmico vem da API em tempo de execução.
* **SPA:** a PWA é uma SPA com service worker e manifest a mais. Sem eles, o app não abre offline nem pode ser instalado.
* **Três camadas:** continuam presentes. A apresentação é a PWA no navegador, a aplicação é a API do IMC e os dados ficam no `localStorage`, onde o histórico fica no próprio aparelho.

### Vantagens e limitações

* **Vantagens:** um único código para computador e celular; instalação sem loja; abre na hora a partir do cache; continua útil sem rede; atualização imediata, porque basta publicar uma nova versão.
* **Limitações:** o acesso a recursos do aparelho é menor que o de um app nativo, e o suporte varia entre navegadores, especialmente no iOS. O cache precisa de versão: um service worker esquecido pode servir arquivos antigos. O conteúdo da SPA também é menos visível para buscadores que o de SSR ou SSG.

## Como o exemplo funciona

```text
Navegador                                              Servidor (Netlify)
┌──────────────────────────────────────────┐          ┌──────────────────────────┐
│ index.html + app.js (SPA, rotas por #)   │  POST    │ /api/imc                 │
│   ├─ tela Calcular ──────────────────────┼─────────▶│ netlify/functions/imc.mjs│
│   ├─ tela Histórico (localStorage)       │◀─────────┤ { imc, classificacao }   │
│   └─ tela Como funciona                  │   JSON   └──────────────────────────┘
│ sw.js (service worker) ── Cache Storage  │
│ manifest.webmanifest (instalação)        │
└──────────────────────────────────────────┘
```

* **Casca do app em cache:** na instalação, o `sw.js` guarda `index.html`, CSS, JS, manifest e ícones (estratégia *cache primeiro*). Nas visitas seguintes, a página abre do cache, com ou sem rede.
* **API sempre pela rede:** requisições para `/api/` passam direto pelo service worker. O resultado depende do que foi digitado, então não faz sentido guardá-lo em cache.
* **Offline:** se a chamada à API falhar, o app calcula no próprio aparelho com a **mesma regra** (`public/imc.js`, compartilhado com o back-end) e avisa: "Calculado no aparelho (offline)". O selo no topo mostra se o app está online ou offline.
* **Versões:** ao mudar os arquivos, troca-se `VERSAO` no `sw.js`; na ativação, o service worker apaga os caches antigos.
* **Instalação:** o botão "Instalar app" aparece quando o navegador dispara o evento `beforeinstallprompt`.

### A regra do IMC

IMC = peso / altura². O resultado é arredondado em uma casa decimal, e a classificação segue as faixas do desafio:

* menor que 18,5: **Magreza**;
* de 18,5 a 24,9: **Normal**;
* acima de 24,9 até 30: **Sobrepeso**;
* maior que 30: **Obesidade**.

A API aceita vírgula ("1,75") e altura em centímetros ("175").

## Estrutura

```text
public/                  front-end publicado (a PWA)
  index.html             casca da SPA
  app.js                 rotas, telas, chamada à API, modo offline e instalação
  imc.js                 regra do IMC (usada pela API e pelo modo offline)
  sw.js                  service worker
  manifest.webmanifest   manifest
  estilos.css, icones/
netlify/functions/imc.mjs  API REST (POST /api/imc)
servidor-local.mjs         servidor de desenvolvimento, sem dependências
testes/imc.test.mjs        testes da regra e da API
```

## Como rodar

Com Node.js 22 ou mais novo, e sem instalar dependências:

```sh
npm run dev   # http://localhost:8080
npm test      # testes (node --test)
```

**Para ver o modo offline:** abra o app, então em DevTools > Application > Service Workers confira o `sw.js` ativo. Em Network, marque *Offline* e recarregue a página: ela abre do cache, e o cálculo é feito no aparelho. O Lighthouse, aba "Lighthouse", também avalia os critérios de PWA.

## Publicação

A Netlify publica a pasta `public/` e a função de `netlify/functions` (configuração em `netlify.toml`), com HTTPS, que é obrigatório para o service worker.
