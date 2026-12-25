-- Sovg'alar: jami 135 ta. Og'irlik = soni, ya'ni har bir sovg'aning chiqish ehtimoli teng.
-- Jadval bo'sh bo'lsagina qo'shiladi. Qavs ichidagi izoh o'yinda ko'rinmaydi, natijada chiqadi.
insert into public.prizes (kind, name_uz, name_cyr, name_ru, weight, stock, is_win, is_active, sort)
select kind, name_uz, name_cyr, name_ru, coalesce(n, 135), n, is_win, is_active, sort from (values
  -- Organic Green chegirmalari: 50 ta
  ('discount', '5% chegirma (Organic Green mahsulotlariga)',  '5% чегирма (Organic Green маҳсулотларига)',  'Скидка 5% (на продукцию Organic Green)',  14, true, true, 1),
  ('discount', '10% chegirma (Organic Green mahsulotlariga)', '10% чегирма (Organic Green маҳсулотларига)', 'Скидка 10% (на продукцию Organic Green)', 12, true, true, 2),
  ('discount', '15% chegirma (Organic Green mahsulotlariga)', '15% чегирма (Organic Green маҳсулотларига)', 'Скидка 15% (на продукцию Organic Green)',  8, true, true, 3),
  ('discount', '20% chegirma (Organic Green mahsulotlariga)', '20% чегирма (Organic Green маҳсулотларига)', 'Скидка 20% (на продукцию Organic Green)',  6, true, true, 4),
  ('discount', '25% chegirma (Organic Green mahsulotlariga)', '25% чегирма (Organic Green маҳсулотларига)', 'Скидка 25% (на продукцию Organic Green)',  4, true, true, 5),
  ('discount', '30% chegirma (Organic Green mahsulotlariga)', '30% чегирма (Organic Green маҳсулотларига)', 'Скидка 30% (на продукцию Organic Green)',  3, true, true, 6),
  ('discount', '40% chegirma (Organic Green mahsulotlariga)', '40% чегирма (Organic Green маҳсулотларига)', 'Скидка 40% (на продукцию Organic Green)',  2, true, true, 7),
  ('discount', '50% chegirma (Organic Green mahsulotlariga)', '50% чегирма (Organic Green маҳсулотларига)', 'Скидка 50% (на продукцию Organic Green)',  1, true, true, 8),
  -- Vaucherlar: 25 ta
  ('voucher', '200 ming so''mlik vaucher (Organic Green mahsulotlari uchun)', '200 минг сўмлик ваучер (Organic Green маҳсулотлари учун)', 'Ваучер на 200 тыс. сум (на продукцию Organic Green)', 20, true, true, 9),
  ('voucher', '500 ming so''mlik vaucher (Organic Green mahsulotlari uchun)', '500 минг сўмлик ваучер (Organic Green маҳсулотлари учун)', 'Ваучер на 500 тыс. сум (на продукцию Organic Green)',  5, true, true, 10),
  -- A'lo Iqlim radiatorlari: 10 ta
  ('radiator', 'Radiatorga 5% chegirma (A''lo Iqlim elektr radiatorlariga)',  'Радиаторга 5% чегирма (A''lo Iqlim электр радиаторларига)',  'Скидка 5% на радиатор (электрические радиаторы A''lo Iqlim)',  5, true, true, 11),
  ('radiator', 'Radiatorga 10% chegirma (A''lo Iqlim elektr radiatorlariga)', 'Радиаторга 10% чегирма (A''lo Iqlim электр радиаторларига)', 'Скидка 10% на радиатор (электрические радиаторы A''lo Iqlim)', 3, true, true, 12),
  ('radiator', 'Radiatorga 15% chegirma (A''lo Iqlim elektr radiatorlariga)', 'Радиаторга 15% чегирма (A''lo Iqlim электр радиаторларига)', 'Скидка 15% на радиатор (электрические радиаторы A''lo Iqlim)', 2, true, true, 13),
  -- Bepul xizmatlar: 50 ta
  ('consult', 'Bepul konsultatsiya (Organic Green mutaxassisidan)', 'Бепул консультация (Organic Green мутахассисидан)', 'Бесплатная консультация (от специалиста Organic Green)', 20, true, true, 14),
  ('tea',     'Bepul fitochoy (Organic Green giyohli choyi)',       'Бепул фиточой (Organic Green гиёҳли чойи)',        'Бесплатный фиточай (травяной чай Organic Green)',        30, true, true, 15),
  -- Yutuqsiz natija: hozir o'chirilgan. Yoqilsa, og'irligi 135 bo'lgani uchun boshida taxminan har ikkinchi odam yutadi.
  ('other', 'Keyingi safar', 'Кейинги сафар', 'В другой раз', null::int, false, false, 16)
) v(kind, name_uz, name_cyr, name_ru, n, is_win, is_active, sort)
where not exists (select 1 from public.prizes);
