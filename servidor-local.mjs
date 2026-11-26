// Servidor local para desenvolvimento, sem dependências: serve public/ e a mesma API de /api/imc.
// Uso: node servidor-local.mjs  ->  http://localhost:8080
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import api from './netlify/functions/imc.mjs';

const PASTA = join(import.meta.dirname, 'public');
const PORTA = Number(process.env.PORT ?? 8080);
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/api/imc') {
    const pedaços = [];
    for await (const p of req) pedaços.push(p);
    const resposta = await api(new Request(url, { method: req.method, body: req.method === 'POST' ? Buffer.concat(pedaços) : undefined }));
    res.writeHead(resposta.status, { 'Content-Type': 'application/json' }).end(await resposta.text());
    return;
  }

  const caminho = normalize(join(PASTA, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!caminho.startsWith(PASTA)) return res.writeHead(403).end();
  try {
    const conteudo = await readFile(caminho);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }).end(conteudo);
  } catch {
    res.writeHead(404).end('Não encontrado');
  }
}).listen(PORTA, () => console.log(`Calculadora de IMC em http://localhost:${PORTA}`));
