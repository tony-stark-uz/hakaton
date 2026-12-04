# E-Poligon (E-TERGOV LAB)

Huquqni muhofaza qilish akademiyasi tinglovchilari uchun virtual tergov poligoni: 102 xabaridan sud hukmigacha bo‘lgan bosqichma-bosqich marshrut (JK 164 — bosqinchilik), protsessual hujjatlar, AI-so‘roq, mentor va o‘zbekcha ovoz.

**Stek:** React 19 + TypeScript + Vite 8 + Tailwind 4 · Express (`server.ts`) · Netlify Functions (`netlify/functions/api.mts`) · PWA.

## Tez boshlash

Talab: Node.js 20+.

```bash
npm install
cp .env.example .env      # kalitlarni kiriting (ixtiyoriy — kalitsiz ham lokal dvigatel ishlaydi)
npm run dev               # http://localhost:3000 — kod o'zgarsa brauzer o'zi yangilanadi
```

Windows’da xuddi shu ishni `.bat` fayllar bajaradi: `ISHGA-TUSHIRISH.bat` (ishga tushirish), `JONLI-REJIM.bat` (ishlab chiqish), `QAYTA-YIGISH.bat` (qayta yig‘ish), `OVOZ-SOZLASH.bat` (ElevenLabs kaliti).

## Buyruqlar

| Buyruq | Vazifa |
|---|---|
| `npm run dev` | Ishlab chiqish serveri (Vite HMR + API), server kodi o‘zgarsa avtomatik qayta ishga tushadi |
| `npm run build` | Production yig‘ish → `dist/` |
| `npm start` | Tayyor `dist/` ni API bilan birga ishga tushirish (port: `PORT`, standart 3000) |
| `npm run check` | Tiplar + yig‘ish + smoke-test (API va 3D model) |
| `npm run clean` | `dist/` va `dev-dist/` ni o‘chirish |

## Muhit o‘zgaruvchilari

`.env.example` ga qarang. Barcha kalitlar faqat serverda o‘qiladi, brauzerga berilmaydi. Kalit bo‘lmasa API `503 + useFallback` qaytaradi va ilova lokal dvigatellarda ishlaydi.

- `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` — AI prokuror, so‘roq, mentor.
- `ELEVENLABS_API_KEY` — o‘zbekcha ovoz (TTS/STT). Tekshirish: `http://localhost:3000/api/voice/test`.

## Tuzilma

```
src/components/route/   Ish maydoni marshruti: bosqichlar 1–5 (Stage*), ma'lumotlar (stage*Data.ts), holat (routeStore.ts)
src/components/practice/ Hujjat blankalari va tekshiruv dvigateli
src/components/voice/   Ovoz (TTS, diktovka)
src/auth/               Lokal avtorizatsiya (demo-hisob)
server/                 AI va ovoz ishlovchilari (Express va Netlify uchun umumiy)
public/                 3D sahna, modellar, taqdimot
```

## Joylash

Netlify: `netlify.toml` tayyor (`npm run build` → `dist`, `/api/*` → funksiya). Kalitlarni Netlify → Site settings → Environment variables ga qo‘shing.

Batafsil ishlab chiqish tarixi va qoidalar: `HANDOVER.md`, `Project_Rules.md`.
