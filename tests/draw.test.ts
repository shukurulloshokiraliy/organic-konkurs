import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Haqiqiy schema.sql va seed.sql xotiradagi Postgres'da ishga tushiriladi.
const sql = (f: string) => readFileSync(new URL(`../supabase/${f}`, import.meta.url), 'utf8');
let db: PGlite;
const LET = 'abdefghijk';
const word = (n: number) => 'Ism' + String(n).split('').map((d) => LET[+d]).join('');
const one = async (q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, any>>(q, p)).rows[0])[0] as any;
const draw = (n: number, over: { name?: string; phone?: string; visitor?: string } = {}) =>
  one('select public.draw_prize($1,$2,$3,$4)', [over.name ?? `${word(n)} Karimov`, over.phone ?? `90${String(1000000 + n)}`, 'uz', over.visitor ?? `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`]);
// Har bir so'rov boshqa IP'dan kelgandek
const ip = (v: string) => one("select set_config('request.headers', $1, false)", [JSON.stringify({ 'cf-connecting-ip': v })]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users (id uuid primary key); create function auth.uid() returns uuid language sql as 'select null::uuid';`);
  await db.exec(sql('schema.sql'));
  await db.exec(sql('schema.sql')); // qayta ishga tushirish xavfsiz
  await db.exec(sql('seed.sql'));
  await db.exec(sql('seed.sql'));
}, 60_000);

describe("sovg'a tanlovi", () => {
  it("sovg'alar soni topshiriqdagidek", async () => {
    const { rows } = await db.query('select kind, sum(stock)::int n from public.prizes where is_active group by kind order by kind');
    expect(rows).toEqual([{ kind: 'consult', n: 20 }, { kind: 'discount', n: 50 }, { kind: 'radiator', n: 10 }, { kind: 'tea', n: 30 }, { kind: 'voucher', n: 25 }]);
  });
  it("yopiq bo'lsa o'ynab bo'lmaydi", async () => { await ip('0'); expect(await draw(1)).toEqual({ error: 'closed' }); });
  it("noto'g'ri ism va raqam o'tmaydi", async () => {
    await db.exec('update public.settings set is_open = true');
    expect((await draw(1, { name: 'Ali' })).error).toBe('bad_name');
    expect((await draw(1, { phone: '123' })).error).toBe('bad_phone');
  });
  it('bir odam bir marta', async () => {
    const first = await draw(1);
    expect(first).toMatchObject({ already: false, is_win: true });
    expect(await draw(1)).toMatchObject({ already: true, code: first.code });
    expect((await draw(2, { phone: '901000001' })).error).toBe('already');
    expect((await draw(2, { name: `Каримов ${word(1)}` })).error).toBe('already_name');
  });
  it("135 kishidan keyin hamma sovg'a aniq o'z sonicha tarqaladi", async () => {
    for (let n = 2; n <= 135; n++) { await ip(String(n)); expect((await draw(n)).error).toBeUndefined(); }
    await ip('oxirgi');
    expect((await draw(136)).error).toBe('no_prizes');
    expect(await one('select count(*)::int from public.prizes p where is_active and stock <> (select count(*) from public.participants x where x.prize_id = p.id)')).toBe(0);
    expect((await one('select public.get_contest()')).prizes.every((p: any) => p.left === 0)).toBe(true);
  });
  it("ehtimol qolgan sovg'a soniga mos", async () => {
    await db.exec('delete from public.participants');
    expect(await one("select round((sum(chance) filter (where id in (select id from public.prizes where kind='tea')) / sum(chance))::numeric, 4)::text from private.live_prizes")).toBe('0.2222');
  });
  it('bitta IP soatiga 60 martadan ortiq urina olmaydi', async () => {
    await ip('bot');
    let last: any;
    for (let i = 0; i < 61; i++) last = await draw(1, { phone: '901000001', name: `${word(1)} Karimov` });
    expect(last.error).toBe('too_many');
  });
  it("mijoz jadvallarni o'qiy olmaydi va admin funksiyasi yopiq", async () => {
    await db.exec('set role anon');
    for (const q of ['select * from public.participants', 'select * from public.prizes', 'select * from private.live_prizes', 'select public.admin_stats()', 'insert into public.admins values (gen_random_uuid())']) await expect(db.query(q)).rejects.toThrow(/permission denied/);
    expect((await one('select public.get_contest()')).is_open).toBe(true);
    await db.exec('reset role');
  });
});
