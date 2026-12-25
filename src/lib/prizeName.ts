import { toCyrillic } from './translit';
import type { PublicPrize } from './api';
import type { Lang } from './i18n';

export function prizeName(p: Pick<PublicPrize, 'name_uz' | 'name_cyr' | 'name_ru'>, lang: Lang): string {
  if (lang === 'ru') return p.name_ru || p.name_uz;
  if (lang === 'cyr') return p.name_cyr || toCyrillic(p.name_uz);
  return p.name_uz;
}

/** "Smart (sensorli displey)" -> ["Smart", "sensorli displey"]: qavsdan oldingisi seksiyada, qavsdagisi izohda. */
export function splitName(full: string): [string, string] {
  const m = full.match(/^(.+?)\s*\((.+)\)\s*$/);
  return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [full, ''];
}
