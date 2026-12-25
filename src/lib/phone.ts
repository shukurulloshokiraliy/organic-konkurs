/** Kiritilgan matndan 9 xonali mahalliy raqamni ajratadi (998 bilan yozilsa ham). */
export function localDigits(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.startsWith('998') && d.length > 9) d = d.slice(3);
  return d.slice(0, 9);
}

/** 901234567 -> "90 123 45 67" */
export function formatLocal(d: string): string {
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
}

/** 998901234567 -> "+998 90 123 45 67" */
export const formatFull = (phone: string) => `+998 ${formatLocal(phone.replace(/^998/, ''))}`;
