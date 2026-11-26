// Testes da regra e da API do IMC (node --test, sem dependências).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularImc, classificar } from '../public/imc.js';
import api from '../netlify/functions/imc.mjs';

test('IMC = peso / altura², arredondado em uma casa', () => {
  assert.deepEqual(calcularImc(70, 1.75), { imc: 22.9, classificacao: 'Normal', peso: 70, altura: 1.75 });
});

test('aceita vírgula e altura em centímetros', () => {
  assert.equal(calcularImc('70,5', '1,75').imc, 23);
  assert.equal(calcularImc(70, 175).altura, 1.75);
});

test('faixas do desafio', () => {
  assert.equal(classificar(18.4), 'Magreza');
  assert.equal(classificar(18.5), 'Normal');
  assert.equal(classificar(24.9), 'Normal');
  assert.equal(classificar(24.95), 'Sobrepeso');
  assert.equal(classificar(30), 'Sobrepeso');
  assert.equal(classificar(30.1), 'Obesidade');
});

test('rejeita valores inválidos', () => {
  assert.ok(calcularImc('', 1.7).erro);
  assert.ok(calcularImc(70, 0).erro);
  assert.ok(calcularImc(-1, 1.7).erro);
});

test('API: POST devolve o cálculo; outros métodos e dados inválidos são recusados', async () => {
  const pedir = (method, corpo) =>
    api(new Request('http://x/api/imc', { method, body: corpo ? JSON.stringify(corpo) : undefined }));
  const ok = await pedir('POST', { peso: 90, altura: 1.7 });
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { imc: 31.1, classificacao: 'Obesidade', peso: 90, altura: 1.7 });
  assert.equal((await pedir('GET')).status, 405);
  assert.equal((await pedir('POST', { peso: 'a', altura: 1.7 })).status, 400);
});
