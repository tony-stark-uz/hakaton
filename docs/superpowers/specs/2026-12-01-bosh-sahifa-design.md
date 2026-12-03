# Bosh sahifa (Dashboard) — yangi dizayn

**Sana:** 2026-12-01 · **Hajmi:** kichik o‘zgarish (bitta sahifa, ma’lumot/mantiq o‘zgarmaydi)

## Nima va nega
Bosh sahifa hakaton hakamlarini birinchi 5 soniyada ishontirishi kerak: bu nima, kim uchun, nimasi kuchli.
Joriy sahifada ~11 ta teng og‘irlikdagi tugma bor, asosiy harakat ko‘rinmaydi, yangi talabaga 0% KPI lar hech narsa aytmaydi.

## Maqsadlar
- Bitta aniq g‘oya va bitta asosiy tugma (davom ettirish / boshlash).
- Zamonaviy, yoqimli, yagona rang tizimi: to‘q ko‘k (#050A14 / #0B1221) + zumrad.
- Talaba nimani o‘rganishini ko‘rsatish: 6 bosqich = 6 ko‘nikma + JPK moddasi.

## Maqsad emas
- Boshqa sahifalar, Layout (yon panel, header) — keyingi bosqichlarda.
- O‘qituvchi uchun kazus qo‘shish (analytics sahifasida qoladi).

## Yondashuvlar (ko‘rib chiqildi)
- **A — Kino-ekran:** to‘q hero, raqamlar, 102→Sud yo‘li, modullar bento-to‘ri. Kuchli birinchi taassurot.
- **B — Ish papkasi:** rasmiy jild uslubi, serif shrift. Esda qoladi, lekin "zamonaviy" emas.
- **C — Missiya paneli:** chapda progress halqa + tugma, o‘ngda 6 ta ko‘nikma kartasi.
- **Tanlandi: A + C (variant D)** — foydalanuvchi qarori.

## Tuzilish (variant D)
1. **Hero (A):** logo qatori, sarlavha «Haqiqiy ishni xavfsiz poligonda yuriting.», qisqa izoh, asosiy tugma + «1 daqiqalik taqdimot», 4 ta raqam (6 / 16 / 3D / AI).
2. **Missiya + bosqichlar (C):** chapda yopishqoq panel — faol ish (102 raqami, sarlavha, tuman), progress halqa, asosiy tugma, 2 ko‘rsatkich (qonuniylik, sudda qaytmaydi). O‘ngda 6 ta karta: rasm, JPK yorlig‘i, «hozir shu yerda», ko‘nikma matni; bosilganda shu bosqichga o‘tadi.
3. **Modullar (A):** 3D hodisa joyi (katta), AI-so‘roq, Kiber-iz, Virtual amaliyot, Virtual sud.

## Quruvchiga qoldirilgan
- Prototipni `DashboardView.tsx` ga toza ko‘chirish, `src/components/prototype/` va App.tsx dagi ulanishni olib tashlash.
- Eski DashboardView’dagi "Asosiy kazusga qaytish" tugmasini va kazuslar bankiga kirishni saqlash (missiya paneliga ixcham).
- Rasmlar og‘ir (700–850 KB) — WebP/kichraytirish keyinroq alohida vazifa.
- JPK yorliqlari caseData.ts dan olingan; huquqshunos tekshiruvi tavsiya etiladi.
- Matnlar 100% o‘zbek lotin yozuvida (.kiro/steering/product.md).
