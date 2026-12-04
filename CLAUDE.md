# Agentlar uchun qisqa yo‘riqnoma

Avval `Project_Rules.md` va `HANDOVER.md` ni o‘qing — ular ustun turadi.

## Asosiy qoidalar
- UI matni — o‘zbek lotin yozuvida; huquqiy asos — amaldagi JPK/JK (lex.uz).
- Ishlayotgan bosqichlar, o‘quv ishlari, dalillar va foydalanuvchi ma’lumotlarini kelishuvsiz o‘chirmang.
- API kalitlari faqat serverda (`server/`), hech qachon `src/` da yoki git’da emas.
- Har bir AI chaqiruvi kalitsiz holatda lokal zaxira bilan ishlashi shart (`useFallback`).
- Yangi API yo‘li ikki joyga qo‘shiladi: `server.ts` va `netlify/functions/api.mts`.

## Tuzilma
- Marshrut: `src/components/route/` — `RouteView.tsx` (bosqichlar `lazy` yuklanadi), holat `routeStore.ts` (`ROUTE_STAGES`, `READY_STAGES` shu yerda).
- Blankalar: `practice/` dagi `BlankLine/BlankArea` va `practiceEngine` tekshiruvlari.
- Ovoz: `server/voice.ts` (ElevenLabs) va `src/components/voice/`.

## Tekshirish
```bash
npm run check   # tsc + build + smoke-test
npm run dev     # http://localhost:3000
```
O‘zgarishdan keyin: tiplar, yig‘ish, smoke-test va brauzerda tegilgan bosqichni qo‘lda bosib chiqish.
