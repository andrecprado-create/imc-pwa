// Regra do IMC, compartilhada pela API (servidor) e pelo modo offline (navegador).
// IMC = peso / altura². Faixas conforme o desafio da Aula 01.

export const FAIXAS = [
  { ate: 18.5, classificacao: 'Magreza', menorQue: true }, // menor que 18,5
  { ate: 24.9, classificacao: 'Normal' }, // de 18,5 a 24,9
  { ate: 30, classificacao: 'Sobrepeso' }, // acima de 24,9 até 30
  { ate: Infinity, classificacao: 'Obesidade' }, // maior que 30
];

/** Aceita número ou texto com vírgula ("1,75"). Altura acima de 3 é tratada como centímetros. */
export function lerNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string') return NaN;
  return Number(valor.trim().replace(',', '.'));
}

export function validar(peso, altura) {
  const p = lerNumero(peso);
  let a = lerNumero(altura);
  if (a > 3) a = a / 100; // 175 -> 1,75 m
  if (!Number.isFinite(p) || p <= 0 || p > 500) return { erro: 'Informe um peso entre 1 e 500 kg.' };
  if (!Number.isFinite(a) || a < 0.5 || a > 2.6) return { erro: 'Informe uma altura entre 0,50 e 2,60 m.' };
  return { peso: p, altura: a };
}

export function classificar(imc) {
  for (const faixa of FAIXAS) {
    if (faixa.menorQue ? imc < faixa.ate : imc <= faixa.ate) return faixa.classificacao;
  }
  return 'Obesidade';
}

/** Calcula o IMC; devolve { imc, classificacao } ou { erro }. */
export function calcularImc(peso, altura) {
  const v = validar(peso, altura);
  if (v.erro) return v;
  const imc = v.peso / (v.altura * v.altura);
  return { imc: Math.round(imc * 10) / 10, classificacao: classificar(imc), peso: v.peso, altura: v.altura };
}
