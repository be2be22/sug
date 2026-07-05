# Suga Panel — پنل مدیریت V2Ray WebSocket

پنل مدیریتی سبک و بهینه برای تولید خودکار کانفیگ‌های V2Ray WebSocket متصل به سرور `suga.app`.

## ✨ ویژگی‌ها

- **تولید خودکار کانفیگ** — VLESS و VMess با UUID تصادفی
- **WebSocket لحظه‌ای** — اتصال زنده از طریق Socket.IO
- **QR Code** — برای اسکن در V2Ray / V2RayN / NapsternetV (پیاده‌سازی اختصاصی، بدون dependency)
- **مانیتورینگ سیستم** — نمایش زنده مصرف CPU و RAM با نوار پیشرفت
- **آمار لحظه‌ای** — تعداد کانفیگ‌های فعال/غیرفعال، ترافیک کل
- **تم تیره RTL** — با فونت فارسی Vazirmatn
- **سبک و بهینه** — بدون dependency اضافی برای QR Code، بدون framework سنگین

## 🏗️ معماری

```
┌──────────────────────────────────────────────────────────────┐
│ Browser (Next.js 16 + React 19 + Tailwind 4 + shadcn/ui)     │
│   - صفحه اصلی پنل                                            │
│   - اتصال WebSocket از طریق XTransformPort                    │
└──────────────────────┬───────────────────────────────────────┘
                       │ socket.io (port 3003 via Caddy)
                       ▼
┌──────────────────────────────────────────────────────────────┐
│ WebSocket Mini-Service (Bun + Socket.IO + Prisma)            │
│   - تولید کانفیگ، مدیریت CRUD                                 │
│   - انتشار آمار هر ۳ ثانیه                                     │
│   - مانیتورینگ CPU و RAM                                      │
└──────────────────────┬───────────────────────────────────────┘
                       │ Prisma Client
                       ▼
                ┌──────────────┐
                │   SQLite     │
                │  (custom.db) │
                └──────────────┘
```

## 📂 ساختار پروژه

```
.
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── configs/route.ts        # GET/POST کانفیگ‌ها
│   │   │   ├── configs/[id]/route.ts   # DELETE/PATCH کانفیگ
│   │   │   └── stats/route.ts          # آمار + سیستم
│   │   ├── layout.tsx                  # RTL + Vazirmatn
│   │   ├── page.tsx                    # داشبورد اصلی
│   │   └── globals.css                 # تم تیره
│   ├── components/admin/
│   │   ├── config-card.tsx             # کارت کانفیگ
│   │   ├── config-list.tsx             # لیست + جستجو
│   │   ├── generate-form.tsx           # فرم تولید
│   │   ├── qr-code.tsx                 # QR Code اختصاصی
│   │   └── stats-bar.tsx               # کاردهای آمار + CPU/RAM
│   ├── hooks/
│   │   └── use-config-socket.ts        # hook اتصال WS
│   └── lib/
│       ├── db.ts                       # Prisma client
│       └── v2ray.ts                    # تولید URL اشتراک
├── mini-services/
│   └── config-ws/
│       ├── index.ts                    # سرویس WebSocket
│       ├── system-stats.ts             # مانیتورینگ CPU/RAM
│       └── v2ray.ts                    # مشترک با frontend
├── prisma/
│   └── schema.prisma                   # مدل Config
└── package.json
```

## 🚀 اجرا

### پیش‌نیازها
- Node.js 20+ یا Bun
- npm / bun

### نصب

```bash
# نصب وابستگی‌ها
bun install

# نصب وابستگی‌های mini-service
cd mini-services/config-ws && bun install && cd ../..

# تنظیم دیتابیس
bun run db:push
```

### اجرا در حالت توسعه

```bash
# ترمینال ۱: Next.js
bun run dev

# ترمینال ۲: WebSocket service
cd mini-services/config-ws && bun run dev
```

سپس به `http://localhost:3000` بروید.

> **نکته:** در محیط Sandbox، Caddy روی پورت ۸۱ قرار دارد و درخواست‌ها را به پورت ۳۰۰۰ فوروارد می‌کند. برای WebSocket باید از `XTransformPort=3003` استفاده شود.

## 📊 فرمت کانفیگ‌ها

### VLESS URL

```
vless://<uuid>@suga.app:443?encryption=none&security=tls&type=ws&host=suga.app&path=%2Fws&sni=suga.app&fp=chrome&alpn=h2%2Chttp%2F1.1#<name>
```

### VMess URL

```
vmess://<base64-encoded-json>
```

JSON شامل:
```json
{
  "v": "2",
  "ps": "<name>",
  "add": "suga.app",
  "port": "443",
  "id": "<uuid>",
  "aid": "0",
  "scy": "auto",
  "net": "ws",
  "type": "none",
  "host": "suga.app",
  "path": "/ws",
  "tls": "tls",
  "sni": "suga.app",
  "alpn": "h2,http/1.1",
  "fp": "chrome"
}
```

## 🔧 تکنولوژی‌ها

| لایه | تکنولوژی |
|------|----------|
| Frontend | Next.js 16, React 19, TypeScript 5 |
| Styling | Tailwind CSS 4, shadcn/ui, Lucide icons |
| State | Hooks + Socket.IO Client |
| Backend | Bun, Socket.IO 4 |
| Database | Prisma ORM + SQLite |
| Font | Vazirmatn (Google Fonts) |

## 📡 رویدادهای WebSocket

| رویداد | جهت | توضیح |
|--------|-----|--------|
| `generate-config` | client → server | درخواست ساخت کانفیگ |
| `delete-config` | client → server | حذف کانفیگ |
| `toggle-config` | client → server | فعال/غیرفعال |
| `register-usage` | client → server | ثبت ترافیک مصرفی |
| `config-generated` | server → client | کانفیگ جدید ساخته شد |
| `config-list-updated` | server → client | آپدیت لیست |
| `config-deleted` | server → client | حذف شد |
| `config-updated` | server → client | تغییر وضعیت |
| `stats-update` | server → client | آمار + CPU/RAM هر ۳ ثانیه |

## 📈 مانیتورینگ سیستم

سرویس WebSocket هر ۳ ثانیه آمار زیر را محاسبه و منتشر می‌کند:

- **CPU**: درصد مصرف (با نمونه‌برداری دوگانه از `os.cpus()`)، تعداد هسته، مدل، Load Average (1/5/15 دقیقه)، Uptime
- **RAM**: کل، آزاد، استفاده‌شده، درصد مصرف

## 📜 لایسنس

MIT License — آزاد برای استفاده و تغییر.

---

ساخته‌شده برای سرور `suga.app` · سبک و بهینه
