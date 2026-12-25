import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { store } from './storage';

export type Lang = 'uz' | 'cyr' | 'ru';
export const LANGS: { id: Lang; label: string; full: string }[] = [
  { id: 'uz', label: "O'z", full: "O'zbekcha" },
  { id: 'cyr', label: 'Ўз', full: 'Ўзбекча' },
  { id: 'ru', label: 'Ру', full: 'Русский' },
];

const uz = {
  games: {
    wheel: { title: "Barabanni aylantiring, sovg'a yuting", lead: "Baraban qaysi sovg'ada to'xtasa, o'sha sizniki.", cta: 'Barabanni aylantirish', busy: 'Aylanmoqda…', sheet: 'Baraban tayyor' },
    boxes: { title: "Qutini oching, sovg'a yuting", lead: "Uchta qutidan bittasini tanlang. Ichida nima borligini ochganda bilasiz.", cta: 'Bitta qutini bosing', busy: 'Quti ochilmoqda…', sheet: 'Quti tanlandi' },
    sprout: { title: "Nihol o'stiring, sovg'a yuting", lead: "Urug'ga suv quying. Gul ochilganda ichidan sovg'angiz chiqadi.", cta: "Urug'ga suv quyish", busy: 'Bosib turing, nihol o\'smoqda', sheet: "Urug' ekildi" },
  },
  boxAria: (n: number) => `${n}-quti`, sound: 'Ovoz', closeSheet: 'Yopish',
  sheetText: "Sovg'ani kimga berishimizni bilishimiz uchun ism va raqamingizni yozing.",
  name: 'Ism va familiyangiz', namePh: 'Masalan, Dilnoza Karimova', phone: 'Telefon raqamingiz',
  submit: 'Davom etish', checking: 'Tekshirilmoqda…',
  consent: "Davom etsangiz, Organic Green ism va raqamingizni saqlashiga va sizga qo'ng'iroq qilishiga rozilik berasiz.",
  left: (n: number, all: number) => `${all} ta sovg'adan ${n} tasi qoldi`,
  allWin: "Har bir ishtirokchi sovg'a oladi, sovg'alar tugaguncha.",
  someWin: "Sovg'alar soni cheklangan, shuning uchun hamma ham yutmaydi.",
  prizes: "O'yindagi sovg'alar", pcs: (n: number) => `${n} ta`, gone: 'Tugadi',
  kinds: {
    discount: { short: 'Chegirma', title: (r: string) => `${r} chegirma`, text: 'Organic Green mahsulotlariga' },
    voucher: { short: 'Vaucher', title: (r: string) => `${r} so'mlik vaucher`, text: 'Organic Green mahsulotlari uchun' },
    radiator: { short: 'Radiator', title: (r: string) => `Radiatorga ${r} chegirma`, text: "A'lo Iqlim elektr radiatorlariga" },
    consult: { short: 'Konsultatsiya', title: () => 'Bepul konsultatsiya', text: 'Organic Green mutaxassisidan' },
    tea: { short: 'Fitochoy', title: () => 'Bepul fitochoy', text: "Organic Green giyohli choyi" },
    other: { short: "Sovg'a", title: () => "Boshqa sovg'alar", text: '' },
  },
  rulesTitle: 'Qoidalar',
  rules: ["Har kim bir marta qatnashadi.", "Sovg'ani kompyuter tasodifiy tanlaydi. Qaysi sovg'adan ko'p qolgan bo'lsa, o'shaning chiqish ehtimoli yuqoriroq.", "Yutganlarga o'zimiz qo'ng'iroq qilamiz. Sovg'ani olishda kodingizni ayting."],
  until: (d: string) => `Konkurs ${d} gacha davom etadi.`,
  winTitle: (n: string) => `${n}, tabriklaymiz!`,
  winNext: (p: string) => `Sovg'ani topshirish uchun ${p} raqamiga qo'ng'iroq qilamiz.`,
  code: 'Sovg\'a kodi', copy: 'Nusxalash', copied: 'Nusxalandi', keep: 'Kodni saqlab qo\'ying: ekranni suratga oling.',
  loseTitle: (n: string) => `${n}, bu safar chiqmadi`,
  loseText: "Qatnashganingiz uchun rahmat. Yangi konkurslarni Telegram kanalimizda e'lon qilamiz.",
  againTitle: "Siz qatnashib bo'lgansiz. Natijangiz:",
  soonTitle: 'Konkurs hali boshlanmagan', endedTitle: 'Konkurs tugadi', soldOutTitle: "Hamma sovg'alar egasini topdi",
  closedText: "Boshlanishini Telegram kanalimizda e'lon qilamiz.", endedText: "Keyingi konkursni Telegram kanalimizda e'lon qilamiz.",
  loadError: "Sahifa yuklanmadi. Internetni tekshirib, qayta urinib ko'ring.", retry: 'Qayta urinish',
  site: 'organicgreen.uz', radiators: 'Radiatorlarni ko\'rish',
  errors: {
    bad_name: "Ism va familiyangizni to'liq yozing.", bad_phone: "Raqam to'liq emas. Masalan: 90 123 45 67.",
    too_many: "Juda ko'p urinish bo'ldi. Bir soatdan keyin qayta urinib ko'ring.",
    already: "Bu raqam allaqachon qatnashgan. Savol bo'lsa, bizga qo'ng'iroq qiling.",
    already_name: "Bu ism-familiya bilan qatnashilgan. Bu siz bo'lmasangiz, bizga qo'ng'iroq qiling.",
    closed: 'Konkurs hozir yopiq.', no_prizes: "Sovg'alar tugadi.",
    network: "Ulanib bo'lmadi. Internetni tekshirib, yana bosing.",
  },
  admin: {
    game: "O'yin turi", gameHint: "Mijozlar darhol yangi o'yinni ko'radi. Sovg'alar va natijalar o'zgarmaydi.", gameNames: { wheel: 'Baraban', boxes: '3 ta quti', sprout: 'Nihol' }, kind: "Sovg'a turi",
    title: 'Konkurs boshqaruvi', login: 'Kirish', email: 'Login', password: 'Parol', logout: 'Chiqish',
    badLogin: "Login yoki parol noto'g'ri.", notAdmin: 'Bu akkauntda admin huquqi yo\'q.',
    report: 'Hisobot', prizes: "Sovg'alar", settings: 'Sozlamalar', openSite: "Saytni ko'rish",
    period: 'Davr', today: 'Bugun', week: '7 kun', month: '30 kun', all: 'Hammasi', custom: 'Boshqa davr', from: 'Dan', to: 'Gacha',
    excel: 'Excel yuklab olish', preparing: 'Tayyorlanmoqda…',
    visitors: 'Saytga kirgan odamlar', visits: 'Jami kirishlar', participants: 'Ishtirokchilar', conversion: 'Qatnashganlar ulushi',
    chart: 'Tashrif va ishtirok', chartVisitors: 'Kirgan odamlar', wonPrizes: 'Qaysi sovg\'a necha marta chiqdi',
    colDate: 'Sana', colName: 'Ism', colPhone: 'Telefon', colPrize: "Yutgan sovg'a", colCode: 'Kod', colStatus: 'Holat', count: 'Soni',
    statusDone: 'Topshirildi', statusWait: 'Kutilmoqda', statusNone: 'Yutuqsiz', summarySheet: 'Umumiy',
    search: 'Ism, raqam yoki kod', allPrizes: "Barcha sovg'alar", empty: 'Bu davrda ishtirokchi yo\'q.', page: (a: number, b: number) => `${a} / ${b}`,
    prev: 'Oldingi', next: 'Keyingi', del: "O'chirish",
    delPerson: (n: string) => `${n} ro'yxatdan butunlay o'chirilsinmi? Uning raqami qayta qatnasha oladi.`,
    addPrize: "Sovg'a qo'shish", editPrize: "Sovg'ani tahrirlash", noPrizes: "Hali sovg'a yo'q. Birinchisini qo'shing, keyin sozlamalarda konkursni oching.",
    nameUz: "Nomi, o'zbekcha (lotin)", nameCyr: "Nomi, o'zbekcha (kirill)", nameRu: 'Nomi, ruscha',
    nameHint: "Qavs ichidagi izoh o'yinda ko'rinmaydi, natijada kichik yoziladi. Masalan: 10% chegirma (Organic Green mahsulotlariga)", uniqueName: "Bir xil ism-familiya qayta qatnashmasin", uniqueNameHint: "Yoqilgan bo'lsa, ismdosh odam ham qatnasha olmaydi. Raqam va brauzer baribir bir martalik.",
    cyrHint: "Bo'sh qolsa, lotinchadan o'zi o'giriladi", ruHint: "Bo'sh qolsa, o'zbekchasi ko'rinadi",
    weight: "Chiqish og'irligi", weightHint: "Odatda sovg'a soniga teng yoziladi. Sovg'a kamaygan sari ehtimoli ham kamayadi.",
    stock: 'Soni', stockHint: "Bo'sh qolsa, cheklanmagan", unlimited: 'cheklanmagan', chance: 'Ehtimoli', left: 'Qoldi',
    isWin: 'Bu haqiqiy sovg\'a', isWinHint: "O'chirilsa, mijozga \"bu safar chiqmadi\" deb ko'rsatiladi",
    active: 'Konkursda qatnashadi', inactive: "O'chirilgan", soldOut: 'Tugagan', order: 'Tartib raqami',
    save: 'Saqlash', cancel: 'Bekor qilish', edit: 'Tahrirlash',
    delPrize: (n: string) => `"${n}" o'chirilsinmi? Avval yutganlar ro'yxatda qoladi.`,
    contestOpen: 'Konkurs ochiq', contestClosed: 'Konkurs yopiq', openHint: "Mijozlar qatnashib, sovg'a yuta oladi.", closedHint: "Mijozlar sahifani ko'radi, lekin qatnasha olmaydi.",
    open: 'Konkursni ochish', close: 'Konkursni yopish', endsAt: 'Tugash sanasi', endsHint: "Shu kun oxirida (Toshkent vaqti) o'zi yopiladi. Bo'sh qolsa, qo'lda yopasiz.",
    saved: 'Saqlandi', failed: 'Bajarilmadi. Qayta urinib ko\'ring.', needPrize: "Avval kamida bitta sovg'a qo'shing.", loading: 'Yuklanmoqda…',
    notConfigured: 'Supabase hali ulanmagan (VITE_SUPABASE_URL, VITE_SUPABASE_KEY).',
  },
};
export type Dict = typeof uz;

const cyr: Dict = {
  games: {
    wheel: { title: 'Барабанни айлантиринг, совға ютинг', lead: 'Барабан қайси совғада тўхтаса, ўша сизники.', cta: 'Барабанни айлантириш', busy: 'Айланмоқда…', sheet: 'Барабан тайёр' },
    boxes: { title: 'Қутини очинг, совға ютинг', lead: 'Учта қутидан биттасини танланг. Ичида нима борлигини очганда биласиз.', cta: 'Битта қутини босинг', busy: 'Қути очилмоқда…', sheet: 'Қути танланди' },
    sprout: { title: 'Ниҳол ўстиринг, совға ютинг', lead: 'Уруғга сув қуйинг. Гул очилганда ичидан совғангиз чиқади.', cta: 'Уруғга сув қуйиш', busy: 'Босиб туринг, ниҳол ўсмоқда', sheet: 'Уруғ экилди' },
  },
  boxAria: (n) => `${n}-қути`, sound: 'Овоз', closeSheet: 'Ёпиш',
  sheetText: 'Совғани кимга беришимизни билишимиз учун исм ва рақамингизни ёзинг.',
  name: 'Исм ва фамилиянгиз', namePh: 'Масалан, Дилноза Каримова', phone: 'Телефон рақамингиз',
  submit: 'Давом этиш', checking: 'Текширилмоқда…',
  consent: 'Давом этсангиз, Organic Green исм ва рақамингизни сақлашига ва сизга қўнғироқ қилишига розилик берасиз.',
  left: (n, all) => `${all} та совғадан ${n} таси қолди`,
  allWin: 'Ҳар бир иштирокчи совға олади, совғалар тугагунча.',
  someWin: 'Совғалар сони чекланган, шунинг учун ҳамма ҳам ютмайди.',
  prizes: 'Ўйиндаги совғалар', pcs: (n) => `${n} та`, gone: 'Тугади',
  kinds: {
    discount: { short: 'Чегирма', title: (r) => `${r} чегирма`, text: 'Organic Green маҳсулотларига' },
    voucher: { short: 'Ваучер', title: (r) => `${r} сўмлик ваучер`, text: 'Organic Green маҳсулотлари учун' },
    radiator: { short: 'Радиатор', title: (r) => `Радиаторга ${r} чегирма`, text: "A'lo Iqlim электр радиаторларига" },
    consult: { short: 'Консультация', title: () => 'Бепул консультация', text: 'Organic Green мутахассисидан' },
    tea: { short: 'Фиточой', title: () => 'Бепул фиточой', text: 'Organic Green гиёҳли чойи' },
    other: { short: 'Совға', title: () => 'Бошқа совғалар', text: '' },
  },
  rulesTitle: 'Қоидалар',
  rules: ['Ҳар ким бир марта қатнашади.', 'Совғани компьютер тасодифий танлайди. Қайси совғадан кўп қолган бўлса, ўшанинг чиқиш эҳтимоли юқорироқ.', 'Ютганларга ўзимиз қўнғироқ қиламиз. Совғани олишда кодингизни айтинг.'],
  until: (d) => `Конкурс ${d} гача давом этади.`,
  winTitle: (n) => `${n}, табриклаймиз!`,
  winNext: (p) => `Совғани топшириш учун ${p} рақамига қўнғироқ қиламиз.`,
  code: 'Совға коди', copy: 'Нусхалаш', copied: 'Нусхаланди', keep: 'Кодни сақлаб қўйинг: экранни суратга олинг.',
  loseTitle: (n) => `${n}, бу сафар чиқмади`,
  loseText: 'Қатнашганингиз учун раҳмат. Янги конкурсларни Telegram каналимизда эълон қиламиз.',
  againTitle: 'Сиз қатнашиб бўлгансиз. Натижангиз:',
  soonTitle: 'Конкурс ҳали бошланмаган', endedTitle: 'Конкурс тугади', soldOutTitle: 'Ҳамма совғалар эгасини топди',
  closedText: 'Бошланишини Telegram каналимизда эълон қиламиз.', endedText: 'Кейинги конкурсни Telegram каналимизда эълон қиламиз.',
  loadError: 'Саҳифа юкланмади. Интернетни текшириб, қайта уриниб кўринг.', retry: 'Қайта уриниш',
  site: 'organicgreen.uz', radiators: 'Радиаторларни кўриш',
  errors: {
    bad_name: 'Исм ва фамилиянгизни тўлиқ ёзинг.', bad_phone: 'Рақам тўлиқ эмас. Масалан: 90 123 45 67.',
    too_many: 'Жуда кўп уриниш бўлди. Бир соатдан кейин қайта уриниб кўринг.',
    already: 'Бу рақам аллақачон қатнашган. Савол бўлса, бизга қўнғироқ қилинг.',
    already_name: 'Бу исм-фамилия билан қатнашилган. Бу сиз бўлмасангиз, бизга қўнғироқ қилинг.',
    closed: 'Конкурс ҳозир ёпиқ.', no_prizes: 'Совғалар тугади.',
    network: 'Уланиб бўлмади. Интернетни текшириб, яна босинг.',
  },
  admin: {
    game: 'Ўйин тури', gameHint: 'Мижозлар дарҳол янги ўйинни кўради. Совғалар ва натижалар ўзгармайди.', gameNames: { wheel: 'Барабан', boxes: '3 та қути', sprout: 'Ниҳол' }, kind: 'Совға тури',
    title: 'Конкурс бошқаруви', login: 'Кириш', email: 'Логин', password: 'Парол', logout: 'Чиқиш',
    badLogin: 'Логин ёки парол нотўғри.', notAdmin: 'Бу аккаунтда админ ҳуқуқи йўқ.',
    report: 'Ҳисобот', prizes: 'Совғалар', settings: 'Созламалар', openSite: 'Сайтни кўриш',
    period: 'Давр', today: 'Бугун', week: '7 кун', month: '30 кун', all: 'Ҳаммаси', custom: 'Бошқа давр', from: 'Дан', to: 'Гача',
    excel: 'Excel юклаб олиш', preparing: 'Тайёрланмоқда…',
    visitors: 'Сайтга кирган одамлар', visits: 'Жами киришлар', participants: 'Иштирокчилар', conversion: 'Қатнашганлар улуши',
    chart: 'Ташриф ва иштирок', chartVisitors: 'Кирган одамлар', wonPrizes: 'Қайси совға неча марта чиқди',
    colDate: 'Сана', colName: 'Исм', colPhone: 'Телефон', colPrize: 'Ютган совға', colCode: 'Код', colStatus: 'Ҳолат', count: 'Сони',
    statusDone: 'Топширилди', statusWait: 'Кутилмоқда', statusNone: 'Ютуқсиз', summarySheet: 'Умумий',
    search: 'Исм, рақам ёки код', allPrizes: 'Барча совғалар', empty: 'Бу даврда иштирокчи йўқ.', page: (a, b) => `${a} / ${b}`,
    prev: 'Олдинги', next: 'Кейинги', del: 'Ўчириш',
    delPerson: (n) => `${n} рўйхатдан бутунлай ўчирилсинми? Унинг рақами қайта қатнаша олади.`,
    addPrize: 'Совға қўшиш', editPrize: 'Совғани таҳрирлаш', noPrizes: 'Ҳали совға йўқ. Биринчисини қўшинг, кейин созламаларда конкурсни очинг.',
    nameUz: 'Номи, ўзбекча (лотин)', nameCyr: 'Номи, ўзбекча (кирилл)', nameRu: 'Номи, русча',
    nameHint: 'Қавс ичидаги изоҳ ўйинда кўринмайди, натижада кичик ёзилади. Масалан: 10% chegirma (Organic Green mahsulotlariga)', uniqueName: 'Бир хил исм-фамилия қайта қатнашмасин', uniqueNameHint: 'Ёқилган бўлса, исмдош одам ҳам қатнаша олмайди. Рақам ва браузер барибир бир марталик.',
    cyrHint: 'Бўш қолса, лотинчадан ўзи ўгирилади', ruHint: 'Бўш қолса, ўзбекчаси кўринади',
    weight: 'Чиқиш оғирлиги', weightHint: 'Одатда совға сонига тенг ёзилади. Совға камайган сари эҳтимоли ҳам камаяди.',
    stock: 'Сони', stockHint: 'Бўш қолса, чекланмаган', unlimited: 'чекланмаган', chance: 'Эҳтимоли', left: 'Қолди',
    isWin: 'Бу ҳақиқий совға', isWinHint: 'Ўчирилса, мижозга «бу сафар чиқмади» деб кўрсатилади',
    active: 'Конкурсда қатнашади', inactive: 'Ўчирилган', soldOut: 'Тугаган', order: 'Тартиб рақами',
    save: 'Сақлаш', cancel: 'Бекор қилиш', edit: 'Таҳрирлаш',
    delPrize: (n) => `«${n}» ўчирилсинми? Аввал ютганлар рўйхатда қолади.`,
    contestOpen: 'Конкурс очиқ', contestClosed: 'Конкурс ёпиқ', openHint: 'Мижозлар қатнашиб, совға юта олади.', closedHint: 'Мижозлар саҳифани кўради, лекин қатнаша олмайди.',
    open: 'Конкурсни очиш', close: 'Конкурсни ёпиш', endsAt: 'Тугаш санаси', endsHint: 'Шу кун охирида (Тошкент вақти) ўзи ёпилади. Бўш қолса, қўлда ёпасиз.',
    saved: 'Сақланди', failed: 'Бажарилмади. Қайта уриниб кўринг.', needPrize: 'Аввал камида битта совға қўшинг.', loading: 'Юкланмоқда…',
    notConfigured: 'Supabase ҳали уланмаган (VITE_SUPABASE_URL, VITE_SUPABASE_KEY).',
  },
};

const ru: Dict = {
  games: {
    wheel: { title: 'Крутите барабан и выигрывайте', lead: 'На каком подарке барабан остановится, тот и ваш.', cta: 'Крутить барабан', busy: 'Крутится…', sheet: 'Барабан готов' },
    boxes: { title: 'Откройте коробку с подарком', lead: 'Выберите одну из трёх коробок. Что внутри, узнаете, когда откроете.', cta: 'Нажмите на коробку', busy: 'Открываем…', sheet: 'Коробка выбрана' },
    sprout: { title: 'Вырастите росток и получите подарок', lead: 'Полейте семечко. Когда цветок раскроется, внутри будет ваш подарок.', cta: 'Полить семечко', busy: 'Держите, росток растёт', sheet: 'Семечко посажено' },
  },
  boxAria: (n) => `Коробка ${n}`, sound: 'Звук', closeSheet: 'Закрыть',
  sheetText: 'Напишите имя и номер, чтобы мы знали, кому вручить подарок.',
  name: 'Имя и фамилия', namePh: 'Например, Дильноза Каримова', phone: 'Номер телефона',
  submit: 'Продолжить', checking: 'Проверяем…',
  consent: 'Продолжая, вы разрешаете Organic Green хранить ваше имя и номер и позвонить вам.',
  left: (n, all) => `Осталось подарков: ${n} из ${all}`,
  allWin: 'Подарок получает каждый участник, пока подарки не закончатся.',
  someWin: 'Число подарков ограничено, поэтому выигрывают не все.',
  prizes: 'Подарки в игре', pcs: (n) => `${n} шт.`, gone: 'Закончились',
  kinds: {
    discount: { short: 'Скидка', title: (r) => `Скидка ${r}`, text: 'На продукцию Organic Green' },
    voucher: { short: 'Ваучер', title: (r) => `Ваучер на ${r} сум`, text: 'На продукцию Organic Green' },
    radiator: { short: 'Радиатор', title: (r) => `Скидка ${r} на радиатор`, text: "На электрические радиаторы A'lo Iqlim" },
    consult: { short: 'Консультация', title: () => 'Бесплатная консультация', text: 'От специалиста Organic Green' },
    tea: { short: 'Фиточай', title: () => 'Бесплатный фиточай', text: 'Травяной чай Organic Green' },
    other: { short: 'Подарок', title: () => 'Другие подарки', text: '' },
  },
  rulesTitle: 'Правила',
  rules: ['Каждый участвует один раз.', 'Подарок случайно выбирает компьютер. Чем больше осталось таких подарков, тем выше шанс, что выпадет именно он.', 'Победителям мы звоним сами. При получении подарка назовите свой код.'],
  until: (d) => `Конкурс продлится до ${d}.`,
  winTitle: (n) => `${n}, поздравляем!`,
  winNext: (p) => `Чтобы вручить подарок, мы позвоним на номер ${p}.`,
  code: 'Код подарка', copy: 'Копировать', copied: 'Скопировано', keep: 'Сохраните код: сделайте снимок экрана.',
  loseTitle: (n) => `${n}, в этот раз не выпало`,
  loseText: 'Спасибо за участие. О новых конкурсах сообщим в нашем Telegram-канале.',
  againTitle: 'Вы уже участвовали. Ваш результат:',
  soonTitle: 'Конкурс ещё не начался', endedTitle: 'Конкурс завершён', soldOutTitle: 'Все подарки нашли владельцев',
  closedText: 'О начале сообщим в нашем Telegram-канале.', endedText: 'О следующем конкурсе сообщим в нашем Telegram-канале.',
  loadError: 'Страница не загрузилась. Проверьте интернет и попробуйте снова.', retry: 'Попробовать снова',
  site: 'organicgreen.uz', radiators: 'Посмотреть радиаторы',
  errors: {
    bad_name: 'Напишите имя и фамилию полностью.', bad_phone: 'Номер неполный. Например: 90 123 45 67.',
    too_many: 'Слишком много попыток. Попробуйте снова через час.',
    already: 'Этот номер уже участвовал. Если есть вопросы, позвоните нам.',
    already_name: 'С этими именем и фамилией уже участвовали. Если это не вы, позвоните нам.',
    closed: 'Конкурс сейчас закрыт.', no_prizes: 'Подарки закончились.',
    network: 'Нет соединения. Проверьте интернет и нажмите ещё раз.',
  },
  admin: {
    game: 'Вид игры', gameHint: 'Клиенты сразу увидят новую игру. Подарки и результаты не изменятся.', gameNames: { wheel: 'Барабан', boxes: '3 коробки', sprout: 'Росток' }, kind: 'Вид подарка',
    title: 'Управление конкурсом', login: 'Войти', email: 'Логин', password: 'Пароль', logout: 'Выйти',
    badLogin: 'Неверный логин или пароль.', notAdmin: 'У этого аккаунта нет прав администратора.',
    report: 'Отчёт', prizes: 'Подарки', settings: 'Настройки', openSite: 'Открыть сайт',
    period: 'Период', today: 'Сегодня', week: '7 дней', month: '30 дней', all: 'Всё время', custom: 'Другой период', from: 'С', to: 'По',
    excel: 'Скачать Excel', preparing: 'Готовим файл…',
    visitors: 'Посетители сайта', visits: 'Всего заходов', participants: 'Участники', conversion: 'Доля участников',
    chart: 'Посещения и участие', chartVisitors: 'Посетители', wonPrizes: 'Сколько раз выпал каждый подарок',
    colDate: 'Дата', colName: 'Имя', colPhone: 'Телефон', colPrize: 'Выигранный подарок', colCode: 'Код', colStatus: 'Статус', count: 'Количество',
    statusDone: 'Вручён', statusWait: 'Ожидает', statusNone: 'Без выигрыша', summarySheet: 'Итоги',
    search: 'Имя, номер или код', allPrizes: 'Все подарки', empty: 'За этот период участников нет.', page: (a, b) => `${a} / ${b}`,
    prev: 'Назад', next: 'Дальше', del: 'Удалить',
    delPerson: (n) => `Удалить ${n} из списка навсегда? Этот номер сможет участвовать снова.`,
    addPrize: 'Добавить подарок', editPrize: 'Изменить подарок', noPrizes: 'Подарков пока нет. Добавьте первый, затем откройте конкурс в настройках.',
    nameUz: 'Название, узбекский (латиница)', nameCyr: 'Название, узбекский (кириллица)', nameRu: 'Название, русский',
    nameHint: 'Пояснение в скобках не видно в игре, в результате оно пишется мелко. Например: 10% chegirma (Organic Green mahsulotlariga)', uniqueName: 'Не допускать повтор имени и фамилии', uniqueNameHint: 'Если включено, полный тёзка тоже не сможет участвовать. Номер и браузер в любом случае одноразовые.',
    cyrHint: 'Если пусто, переведём с латиницы автоматически', ruHint: 'Если пусто, покажем узбекское',
    weight: 'Вес выпадения', weightHint: 'Обычно равен количеству подарков. По мере выдачи шанс уменьшается.',
    stock: 'Количество', stockHint: 'Если пусто, без ограничений', unlimited: 'без ограничений', chance: 'Вероятность', left: 'Осталось',
    isWin: 'Это настоящий подарок', isWinHint: 'Если выключить, клиент увидит «в этот раз не выпало»',
    active: 'Участвует в конкурсе', inactive: 'Выключен', soldOut: 'Закончился', order: 'Порядковый номер',
    save: 'Сохранить', cancel: 'Отмена', edit: 'Изменить',
    delPrize: (n) => `Удалить «${n}»? Те, кто уже выиграл, останутся в списке.`,
    contestOpen: 'Конкурс открыт', contestClosed: 'Конкурс закрыт', openHint: 'Клиенты могут участвовать и выигрывать.', closedHint: 'Клиенты видят страницу, но участвовать не могут.',
    open: 'Открыть конкурс', close: 'Закрыть конкурс', endsAt: 'Дата окончания', endsHint: 'Закроется сам в конце этого дня (по Ташкенту). Если пусто, закроете вручную.',
    saved: 'Сохранено', failed: 'Не получилось. Попробуйте ещё раз.', needPrize: 'Сначала добавьте хотя бы один подарок.', loading: 'Загрузка…',
    notConfigured: 'Supabase ещё не подключён (VITE_SUPABASE_URL, VITE_SUPABASE_KEY).',
  },
};

const DICTS: Record<Lang, Dict> = { uz, cyr, ru };
const isLang = (v: string | null): v is Lang => v === 'uz' || v === 'cyr' || v === 'ru';

function initialLang(): Lang {
  const q = new URLSearchParams(location.search).get('lang');
  if (isLang(q)) return q;
  const saved = store.get('og_lang');
  if (isLang(saved)) return saved;
  return navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'uz';
}

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: Dict }>(null!);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  useEffect(() => {
    store.set('og_lang', lang);
    document.documentElement.lang = lang === 'cyr' ? 'uz-Cyrl' : lang;
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t: DICTS[lang] }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
