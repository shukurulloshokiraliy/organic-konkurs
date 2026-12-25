const PAIRS: [RegExp, string][] = [
  [/o['‘’ʻʼ`]/g, 'ў'], [/O['‘’ʻʼ`]/g, 'Ў'], [/g['‘’ʻʼ`]/g, 'ғ'], [/G['‘’ʻʼ`]/g, 'Ғ'],
  [/sh/g, 'ш'], [/S[hH]/g, 'Ш'], [/ch/g, 'ч'], [/C[hH]/g, 'Ч'],
  [/yo/g, 'ё'], [/Y[oO]/g, 'Ё'], [/yu/g, 'ю'], [/Y[uU]/g, 'Ю'], [/ya/g, 'я'], [/Y[aA]/g, 'Я'],
  [/ye/g, 'е'], [/Y[eE]/g, 'Е'], [/(^|[^\p{L}])e/gu, '$1э'], [/(^|[^\p{L}])E/gu, '$1Э'],
];
const FROM = "abdefghijklmnopqrstuvxyzABDEFGHIJKLMNOPQRSTUVXYZ'’‘ʻʼ";
const TO = 'абдефгҳижклмнопқрстувхйзАБДЕФГҲИЖКЛМНОПҚРСТУВХЙЗъъъъъ';
const MAP = new Map([...FROM].map((c, i) => [c, [...TO][i]]));

/** O'zbek lotinidan kirillga: admin kirillcha nom yozmasa ishlatiladi. */
export function toCyrillic(text: string): string {
  let s = text;
  for (const [re, to] of PAIRS) s = s.replace(re, to);
  return [...s].map((c) => MAP.get(c) ?? c).join('');
}
