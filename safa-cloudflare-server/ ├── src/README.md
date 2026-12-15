# SAFA Cloudflare Server

سرور واسط امن برای پروژه PersianLiveDubAI / SAFA TV. این نسخه آغازین، درخواست‌های JSON را از برنامه دریافت می‌کند و از طریق Cloudflare Worker به Gemini `generateContent` می‌فرستد. کلید Gemini فقط در Secrets کلادفلر نگهداری می‌شود و نباید داخل برنامه اندروید یا GitHub قرار بگیرد.

## امکانات این نسخه

- مسیر بررسی سلامت: `GET /health`
- مسیر امن Gemini: `POST /api/gemini/generate`
- احراز هویت برنامه با `Authorization: Bearer ...`
- نگهداری کلید Gemini در Cloudflare Secret
- انتقال پاسخ Gemini به برنامه

> توجه: این نسخه یک پراکسی پایه برای Gemini `generateContent` است؛ هنوز موتور کامل دوبله زنده، تبدیل گفتار به متن، تولید صدای فارسی یا همگام‌سازی صوتی را پیاده‌سازی نمی‌کند.

## ۱) آپلود در GitHub

محتویات ZIP را استخراج کنید و تمام فایل‌ها و پوشه‌ها را در ریشه مخزن زیر آپلود کنید:

`https://github.com/PersianLiveDubAI/safa-cloudflare-server`

ساختار باید شبیه این باشد:

```text
safa-cloudflare-server/
├── src/
│   └── index.js
├── .gitignore
├── package.json
├── README.md
└── wrangler.toml
```

## ۲) ساخت Worker در Cloudflare

1. وارد داشبورد Cloudflare شوید.
2. از بخش Workers & Pages یک Worker بسازید یا از اتصال Git مخزن را به Worker متصل کنید.
3. اگر از اتصال Git استفاده می‌کنید، مخزن `PersianLiveDubAI/safa-cloudflare-server` را انتخاب کنید.
4. دستور build لازم نیست؛ فایل ورودی `src/index.js` است و تنظیمات در `wrangler.toml` قرار دارد.

## ۳) افزودن Secretها

در تنظیمات Worker، بخش Settings → Variables and Secrets، دو مقدار زیر را به‌صورت **Secret** اضافه کنید:

- `GEMINI_API_KEY` = کلید API اختصاصی Gemini شما
- `SAFA_CLIENT_TOKEN` = یک توکن تصادفی و طولانی که خودتان می‌سازید

این دو مقدار را در GitHub، کد اندرویدِ عمومی یا پیام‌ها قرار ندهید. توکن برنامه باید در محل امن برنامه نگهداری شود؛ برای نسخه تولیدی بهتر است احراز هویت کاربر و محدودیت نرخ نیز اضافه شود.

متغیر معمولی اختیاری:

- `GEMINI_MODEL` = نام مدل Gemini که در حساب شما فعال است؛ مقدار پیش‌فرض `gemini-2.0-flash` است.
- `ALLOWED_ORIGINS` = فهرست Originهای مرورگر، جداشده با کاما. برای کلاینت اندرویدِ native معمولاً Origin ارسال نمی‌شود.

## ۴) آزمایش

آدرس Worker خود را جایگزین `YOUR-WORKER.workers.dev` کنید.

بررسی سلامت:

```bash
curl https://YOUR-WORKER.workers.dev/health
```

درخواست آزمایشی:

```bash
curl -X POST \
  https://YOUR-WORKER.workers.dev/api/gemini/generate \
  -H "Authorization: Bearer YOUR_SAFA_CLIENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contents": [
      {
        "parts": [
          {"text": "به فارسی سلام کن"}
        ]
      }
    ]
  }'
```

پاسخ موفق Gemini معمولاً شامل `candidates` خواهد بود. خطاهای upstream با کد وضعیت اصلی برگردانده می‌شوند.

## ۵) شکل درخواست از برنامه

برنامه باید درخواست POST را به این نشانی بفرستد:

`https://YOUR-WORKER.workers.dev/api/gemini/generate`

هدرها:

```text
Authorization: Bearer YOUR_SAFA_CLIENT_TOKEN
Content-Type: application/json
```

بدنه، JSON مطابق API `generateContent` جمینای است. نام مدل در سمت سرور تنظیم می‌شود.

## نکات امنیتی مهم

- هیچ‌وقت `GEMINI_API_KEY` را داخل APK قرار ندهید.
- توکن نمونه یا توکن ساده و قابل حدس انتخاب نکنید.
- اگر توکن لو رفت، آن را در Cloudflare عوض کنید.
- قبل از انتشار عمومی، محدودیت نرخ، سهمیه مصرف، ثبت خطای بدون اطلاعات محرمانه و احراز هویت اختصاصی کاربران را اضافه کنید.
- از ارسال فایل صوتی حجیم به این مسیر پایه خودداری کنید؛ برای دوبله زنده و صوت بلادرنگ باید مسیر و پروتکل مناسب جداگانه طراحی شود.

## نسخه و وضعیت

Starter v1.0 — زیرساخت اولیه پراکسی Gemini. استقرار و اتصال به اپلیکیشن اندروید هنوز باید انجام و آزمایش شود.
