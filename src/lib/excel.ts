import type { Participant, Stats } from './api';
import { formatDateTime, today } from './period';
import { formatFull } from './phone';
import type { Dict } from './i18n';

/** Hisobot: 1-varaq ishtirokchilar, 2-varaq umumiy sonlar. */
export async function downloadReport(rows: Participant[], stats: Stats, periodLabel: string, t: Dict) {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const head = (value: string) => ({ value, fontWeight: 'bold' as const, backgroundColor: '#1B5E3E', textColor: '#FFFFFF', height: 24, alignVertical: 'center' as const });
  const text = (value: string) => ({ value, type: String });
  const num = (value: number) => ({ value, type: Number });
  const a = t.admin;

  const people = [
    ['№', a.colDate, a.colName, a.colPhone, a.colPrize, a.colCode, a.colStatus].map(head),
    ...rows.map((r, i) => [
      num(i + 1), text(formatDateTime(r.created_at)), text(r.name), text(formatFull(r.phone)),
      text(r.prize_name), text(r.code), text(!r.is_win ? a.statusNone : r.is_delivered ? a.statusDone : a.statusWait),
    ]),
  ];
  const summary = [
    [head(a.report), head('')],
    [text(a.period), text(periodLabel)],
    [text(a.visitors), num(stats.visitors)],
    [text(a.visits), num(stats.visits)],
    [text(a.participants), num(stats.participants)],
    [null, null],
    [head(a.colPrize), head(a.count)],
    ...stats.prizes.map((p) => [text(p.name), num(p.n)]),
  ];

  await writeExcelFile([
    { data: people, sheet: a.participants.slice(0, 31), stickyRowsCount: 1,
      columns: [{ width: 6 }, { width: 18 }, { width: 26 }, { width: 20 }, { width: 32 }, { width: 11 }, { width: 16 }] },
    { data: summary, sheet: a.summarySheet.slice(0, 31), columns: [{ width: 34 }, { width: 26 }] },
  ]).toFile(`organicgreen-konkurs-${today()}.xlsx`);
}
