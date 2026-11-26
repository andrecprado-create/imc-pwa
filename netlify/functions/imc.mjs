// API REST do IMC (back-end): POST /api/imc com { peso, altura } -> { imc, classificacao }.
import { calcularImc } from '../../public/imc.js';

export default async (req) => {
  if (req.method !== 'POST') return Response.json({ erro: 'Use POST.' }, { status: 405 });
  const corpo = await req.json().catch(() => null);
  const resultado = calcularImc(corpo?.peso, corpo?.altura);
  return Response.json(resultado, { status: resultado.erro ? 400 : 200 });
};

export const config = { path: '/api/imc' };
