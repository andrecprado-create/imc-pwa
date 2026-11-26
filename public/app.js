// SPA da calculadora de IMC: roteamento por hash, chamada à API REST e modo offline.
import { calcularImc } from './imc.js';

const tela = document.getElementById('tela');
const seloConexao = document.getElementById('conexao');
const botaoInstalar = document.getElementById('instalar');
const CHAVE_HISTORICO = 'imc:historico';

// ---------- Estado no cliente ----------

function lerHistorico() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_HISTORICO)) ?? [];
  } catch {
    return [];
  }
}

function guardarNoHistorico(item) {
  const lista = [item, ...lerHistorico()].slice(0, 20);
  try {
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lista));
  } catch {
    /* sem armazenamento: o cálculo continua funcionando */
  }
}

// ---------- Comunicação com o back-end (REST + JSON) ----------

/** Pede o cálculo à API; sem conexão, calcula no próprio aparelho com a mesma regra. */
async function calcular(peso, altura) {
  try {
    const resposta = await fetch('/api/imc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peso, altura }),
    });
    const dados = await resposta.json();
    return { ...dados, origem: 'servidor' };
  } catch {
    return { ...calcularImc(peso, altura), origem: 'aparelho (offline)' };
  }
}

// ---------- Telas ----------

const formatar = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function telaCalcular() {
  tela.innerHTML = `
    <section class="cartao">
      <form id="formulario" novalidate>
        <label>Peso (kg)
          <input name="peso" inputmode="decimal" placeholder="Ex.: 70,5" required autocomplete="off">
        </label>
        <label>Altura (m)
          <input name="altura" inputmode="decimal" placeholder="Ex.: 1,75" required autocomplete="off">
        </label>
        <button type="submit">Calcular</button>
      </form>
    </section>
    <section id="resultado" class="cartao resultado" aria-live="polite" hidden></section>`;

  const formulario = document.getElementById('formulario');
  const caixa = document.getElementById('resultado');

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const { peso, altura } = Object.fromEntries(new FormData(formulario));
    caixa.hidden = false;
    caixa.innerHTML = '<p>Calculando…</p>';
    const r = await calcular(peso, altura);
    if (r.erro) {
      caixa.innerHTML = `<p class="erro">${r.erro}</p>`;
      return;
    }
    caixa.innerHTML = `
      <p class="valor">${formatar(r.imc)}</p>
      <p class="faixa">${r.classificacao}</p>
      <p class="origem">Calculado no ${r.origem}.</p>`;
    guardarNoHistorico({ ...r, quando: new Date().toISOString() });
  });
}

function telaHistorico() {
  const lista = lerHistorico();
  tela.innerHTML = `
    <section class="cartao">
      <h2>Últimos cálculos</h2>
      ${
        lista.length === 0
          ? '<p>Nenhum cálculo ainda.</p>'
          : `<ul class="historico">${lista
              .map(
                (i) => `<li><span><strong>${formatar(i.imc)}</strong> · ${i.classificacao}<br>
                  <small>${formatar(i.peso)} kg · ${i.altura.toLocaleString('pt-BR')} m · ${i.origem}</small></span>
                  <small>${new Date(i.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></li>`,
              )
              .join('')}</ul>
             <button id="limpar" class="botao-texto">Limpar histórico</button>`
      }
    </section>`;
  document.getElementById('limpar')?.addEventListener('click', () => {
    localStorage.removeItem(CHAVE_HISTORICO);
    telaHistorico();
  });
}

function telaSobre() {
  tela.innerHTML = `
    <section class="cartao">
      <h2>Como funciona</h2>
      <p>Este app é uma <strong>PWA</strong> (Progressive Web App): uma SPA que usa recursos do navegador para funcionar como um aplicativo.</p>
      <ul>
        <li><strong>SPA:</strong> uma única página; as telas são trocadas pelo JavaScript, sem recarregar.</li>
        <li><strong>API REST:</strong> o cálculo é feito no servidor em <code>POST /api/imc</code>, com JSON.</li>
        <li><strong>Service worker:</strong> guarda a "casca" do app em cache; ele abre mesmo sem internet.</li>
        <li><strong>Offline:</strong> sem conexão, o app calcula no aparelho com a mesma regra e avisa.</li>
        <li><strong>Manifest:</strong> nome, ícones e cores para instalar na tela inicial.</li>
      </ul>
    </section>`;
}

// ---------- Roteamento (hash) ----------

const rotas = { '/': telaCalcular, '/historico': telaHistorico, '/sobre': telaSobre };

function navegar() {
  const rota = location.hash.replace(/^#/, '') || '/';
  (rotas[rota] ?? telaCalcular)();
  document.querySelectorAll('.abas a').forEach((a) => {
    a.toggleAttribute('aria-current', a.dataset.rota === rota);
    if (a.dataset.rota === rota) a.setAttribute('aria-current', 'page');
  });
  tela.focus();
}

window.addEventListener('hashchange', navegar);
navegar();

// ---------- Recursos de PWA ----------

function atualizarConexao() {
  const online = navigator.onLine;
  seloConexao.textContent = online ? 'online' : 'offline';
  seloConexao.classList.toggle('offline', !online);
}
window.addEventListener('online', atualizarConexao);
window.addEventListener('offline', atualizarConexao);
atualizarConexao();

let pedidoInstalacao = null;
window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault();
  pedidoInstalacao = evento;
  botaoInstalar.hidden = false;
});
botaoInstalar.addEventListener('click', async () => {
  if (!pedidoInstalacao) return;
  pedidoInstalacao.prompt();
  await pedidoInstalacao.userChoice;
  pedidoInstalacao = null;
  botaoInstalar.hidden = true;
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
