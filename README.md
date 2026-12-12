<div align="center">

# OrganLMS

سامانه مدیریت آموزش چندسازمانی برای آموزشگاه‌ها و تیم‌های آموزشی

[![CI](https://github.com/MASolutionExpert/OrganLMS/actions/workflows/ci.yml/badge.svg)](https://github.com/MASolutionExpert/OrganLMS/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB.svg)](https://www.python.org/)
[![Django](https://img.shields.io/badge/Django-6-092E20.svg)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-19-149ECA.svg)](https://react.dev/)

</div>

OrganLMS یک پروژه واقعی و مستقل است. در این نسخه، پنل سوپر ادمین، مدیریت سازمان‌ها، مدیریت اپراتورها، تنظیمات سازمان و ثبت ورود اپراتورها وجود دارد. همه داده‌ها از API واقعی خوانده می‌شوند و هیچ بخش نمایشی یا داده ساختگی در رفتار اصلی برنامه نیست.

---

## امکانات اصلی

- **مدیریت چند سازمانی:** هر سازمان، کاربران، دوره‌ها، دسته‌ها و داده‌های مستقل خود را دارد.
- **پنل سوپر ادمین:** مدیریت سازمان‌ها، اپراتورها، آمار کل سامانه و تنظیمات سازمان.
- **پنل سازمان:** مدیریت کاربران عادی، دوره‌ها، دسته‌ها، ارزیابی و پیشرفت.
- **محدودیت اپراتور:** اپراتور فقط کاربر عادی مدیریت می‌کند و اجازه ساخت یا ویرایش ادمین، اپراتور و سوپر ادمین را ندارد.
- **لاگ ورود اپراتور:** زمان و اطلاعات ورود ادمین سازمان و مدرس ثبت و از پنل سوپر ادمین قابل جست‌وجو است.
- **ساخت دوره:** مسیر آموزشی، سطح، فصل، گام، ویدئو، فایل، تکلیف، آزمون و پیش‌نیاز.
- **ارزیابی و پیشرفت:** صف بررسی تکالیف، نمره، بازخورد، گزارش پیشرفت و گواهی پایان دوره.
- **کار پس‌زمینه:** Celery برای ایمیل و محاسبه روزانه تحلیل‌ها.
- **API واقعی:** Django REST Framework با JWT و مستندات OpenAPI.

## معماری

| بخش | فناوری | مسیر |
|---|---|---|
| API و پنل مدیریت | Django 6، Django REST Framework، Celery | ریشه پروژه |
| رابط وب | React 19، TypeScript، Vite، Tailwind CSS | `frontend/` |
| دیتابیس | PostgreSQL 16 | Docker volume |
| کش و صف | Redis 7 | Docker volume |
| وب‌سرور و TLS | Caddy برای فایل‌های ثابت، reverse proxy و گواهی | `deploy/` |
| فایل‌های کاربر | Docker volume یا S3 | `media_data` یا تنظیمات S3 |

---

# نصب روی سرور

این روش برای Ubuntu و Debian ساخته شده است. نصب‌کننده همه کارهای لازم را انجام می‌دهد:

1. نصب Docker Engine و Docker Compose.
2. دریافت اطلاعات واقعی دامنه، ایمیل، سازمان، مدیر، ایمیل و فضای ذخیره‌سازی.
3. دریافت ایمیج‌های آماده backend و web از GHCR. اگر registry در دسترس نباشد، برنامه به‌صورت محلی داخل Docker build می‌شود.
4. نصب PostgreSQL، Redis، Django، Celery، Celery Beat و Caddy در کانتینرهای جدا.
5. ساخت دیتابیس، volumeهای دائمی، migrationها و کاربر مدیر اول.
6. فعال‌سازی reverse proxy و دریافت خودکار گواهی TLS برای دامنه.

## پیش‌نیازها

- یک سرور Ubuntu 22.04+ یا Debian 12+ با دسترسی `sudo`.
- دامنه‌ای که رکورد `A` آن به IP سرور اشاره می‌کند.
- باز بودن پورت‌های `80` و `443` در فایروال سرور و شبکه.
- دسترسی به DNS و یک ایمیل معتبر.

## مراحل نصب

### ۱. دریافت نسخه موردنظر

برای آخرین نسخه پیش‌انتشار تأییدنشده:

```bash
git clone --branch v1.1.0-rc.8 --depth 1 https://github.com/MASolutionExpert/OrganLMS.git
cd OrganLMS
```

پس از انتشار نسخه پایدار و تأیید آن، برچسب پایدار (مانند `v1.1.0`) را جایگزین کنید. فهرست برچسب‌ها در صفحه [Releases](https://github.com/MASolutionExpert/OrganLMS/releases) است.

### ۲. اجرای نصب‌کننده

```bash
sudo bash deploy/install.sh
```

نصب‌کننده پرسش‌های زیر را می‌پرسد:

- دامنه اصلی برنامه.
- ایمیل دریافت هشدار انقضای گواهی TLS.
- نام، شناسه و ایمیل مدیر اول.
- رمز عبور مدیر اول.
- روش ارسال ایمیل: SMTP، AWS SES یا حالت کنسولی.
- روش ذخیره فایل: volume محلی دائمی یا S3.

مسیر پیش‌فرض نصب `/opt/organlms` است. برای تغییر آن:

```bash
sudo INSTALL_DIR=/srv/organlms bash deploy/install.sh
```

نصب‌کننده هر مرحله، خطا و کد خروج را در یک فایل لاگ زمان‌دار در مسیر `/var/log/organlms` ثبت می‌کند. نام فایل هنگام اجرا نمایش داده می‌شود. برای مثال:

```bash
ls -lt /var/log/organlms
tail -f /var/log/organlms/install-20260712T101500Z.log
```

اگر مسیر `/var/log/organlms` قابل نوشتن نباشد، لاگ در `logs/` کنار پروژه ذخیره می‌شود. برای تغییر مسیر لاگ از متغیر `ORGANLMS_LOG_DIR` استفاده کنید:

```bash
sudo ORGANLMS_LOG_DIR=/srv/logs/organlms bash deploy/install.sh
```

### نکته درباره خطای 403 در Docker Hub

بعضی سرورها در دریافت تصویر از Docker Hub خطای `403 Forbidden` می‌گیرند. نصب‌کننده برای PostgreSQL و Redis ابتدا Docker Hub و سپس `mirror.gcr.io` و `public.ecr.aws` را امتحان می‌کند. اگر هیچ‌کدام در دسترس نبود، نصب با خطا متوقف می‌شود و نام تصویر مشکل‌دار در لاگ ثبت می‌شود.

ایمیج‌های backend و web برای هر release از GHCR عمومی دریافت می‌شوند. این مسیر از Docker Hub مستقل است و معمولاً نصب را بسیار سریع‌تر می‌کند. اگر GHCR در دسترس نباشد، نصب‌کننده همان ایمیج‌ها را در سرور build می‌کند.

برای تعیین آینه‌های دلخواه از متغیر `ORGANLMS_DOCKER_MIRRORS` استفاده کنید:

```bash
sudo ORGANLMS_DOCKER_MIRRORS="mirror.gcr.io/library" bash deploy/install.sh
```

برای تعیین registry دیگری از `ORGANLMS_REGISTRY` استفاده کنید. مقدار پیش‌فرض `ghcr.io/masolutionexpert/organlms` است.

### نکته درباره خطای 403 در نصب Docker

اگر سرور به `download.docker.com` دسترسی نداشته باشد، نصب‌کننده برای کلید امضا و مخزن apt داکر به‌ترتیب آینه‌های عمومی مانند `mirrors.aliyun.com/docker-ce` و `linux-mirror.liara.ir` را امتحان می‌کند. اگر مخزن داکر از قبل روی سرور تنظیم و کارکرده باشد، همان حفظ می‌شود. در صورت شکست همه منابع، فایل مخزن قبلی بازگردانده و نصب با پیام روشن متوقف می‌شود.

کلید داکر فقط زمانی پذیرفته می‌شود که اثر انگشت اصلی آن برابر `9DC858229FC7DD38854AE2D88D81803C0EBFCD88` باشد. کلید `linux-mirror.liara.ir` و کلید رسمی Docker در این بررسی دقیقاً یکسان بودند.

### ایمیج‌ها و وابستگی‌ها چگونه نصب می‌شوند؟

- `postgres:16-alpine` و `redis:7-alpine` ایمیج‌های رسمی هستند و در زمان نصب دریافت می‌شوند. PostgreSQL و Redis روی میزبان پورت عمومی ندارند.
- `organlms-backend` و `organlms-web` برای هر tag در GitHub Actions ساخته و در `ghcr.io/masolutionexpert/organlms` منتشر می‌شوند. نصب‌کننده این دو ایمیج آماده را pull می‌کند.
- اگر pull ایمیج آماده شکست بخورد، همان Dockerfileهای داخل پروژه روی سرور اجرا می‌شوند. در این حالت Node و پکیج‌های Python داخل مرحله build نصب می‌شوند و در تصویر نهایی باقی می‌مانند.
- وابستگی‌های Python از `requirements.txt` و وابستگی‌های frontend از `frontend/package-lock.json` می‌آیند. بنابراین نسخه و منبع هر وابستگی در خود پروژه ثبت و قابل بازبینی است.
- migrationها، ایمیج‌های static و volumeهای داده هنگام بالا آمدن سرویس در سرور ساخته می‌شوند؛ این‌ها در زمان build به سرور کپی نمی‌شوند.

### ایزوله‌سازی و امنیت

- فقط کانتینر Caddy پورت‌های `80` و `443` را روی میزبان باز می‌کند.
- PostgreSQL و Redis فقط به شبکه داخلی Compose وصل‌اند و از میزبان یا اینترنت قابل دسترسی نیستند.
- backend، Celery و Beat با کاربر غیر root اجرا می‌شوند و همه Linux capabilityهای آن‌ها حذف شده است.
- کانتینر عمومی Caddy فقط دامنه و ایمیل ACME را می‌گیرد. رمز دیتابیس، SMTP، S3 و `SECRET_KEY` به آن داده نمی‌شوند.
- داده‌های دیتابیس، فایل‌های آپلودی، static، گواهی TLS و تنظیمات Caddy در volumeهای نام‌دار Compose نگهداری می‌شوند.
- `no-new-privileges` برای همه سرویس‌ها و محدودیت اندازه لاگ Docker فعال است.

Docker روی میزبان اجرا می‌شود و کاربران گروه `docker` عملاً دسترسی root دارند. همچنین Docker از kernel میزبان استفاده می‌کند و ماشین مجازی نیست. بنابراین به‌روزرسانی امنیتی میزبان، فایروال، backup و محدودکردن کاربران `docker` همچنان مسئولیت سرور است.

### ادامه نصب نیمه‌کاره

اگر نصب قبلی وسط کار متوقف شده باشد، پوشه `/opt/organlms` و فایل `.env` باقی می‌مانند. در این حالت نصب‌کننده را دوباره اجرا کنید:

```bash
cd /opt/organlms
sudo bash deploy/install.sh
```

نصب‌کننده می‌بیند که هیچ کانتینری وجود ندارد، پس نصب نیمه‌کاره را ادامه می‌دهد. تنظیمات موجود در `.env` حفظ می‌شود و فقط اطلاعات سازمان و مدیر اول را دوباره می‌پرسد. اگر کانتینرها از قبل وجود داشته باشند، نصب‌کننده خطا می‌دهد و باید از `deploy/update.sh` برای به‌روزرسانی استفاده کنید.

### ۳. بررسی پایان نصب

پس از پایان موفق:

```text
https://YOUR-DOMAIN
https://YOUR-DOMAIN/admin/
https://YOUR-DOMAIN/api/docs/
```

Caddy پس از اتصال دامنه، گواهی معتبر Let's Encrypt را خودکار می‌گیرد. اگر گواهی صادر نشد، ابتدا DNS، پورت‌های `80/443` و ساعت سیستم سرور را بررسی کنید:

```bash
cd /opt/organlms
docker compose --env-file .env -f deploy/docker-compose.prod.yml logs web
```

> در زمان نصب، `DNSSEC` یا فایروال سازمانی نباید پاسخ چالش گواهی ACME را مسدود کند.

---

# بهره‌برداری

همه فرمان‌ها از مسیر نصب اجرا می‌شوند:

```bash
cd /opt/organlms
```

## وضعیت و لاگ سرویس‌ها

```bash
docker compose --env-file .env -f deploy/docker-compose.prod.yml ps
docker compose --env-file .env -f deploy/docker-compose.prod.yml logs -f backend
docker compose --env-file .env -f deploy/docker-compose.prod.yml logs -f web
```

## پشتیبان‌گیری

فرمان زیر از دیتابیس PostgreSQL و volume فایل‌ها نسخه پشتیبان می‌گیرد:

```bash
bash deploy/backup.sh
```

نسخه‌ها در `backups/` نگه‌داری می‌شوند. حذف volumeها با دستور `docker compose ... down -v` تمام داده‌ها را پاک می‌کند؛ این دستور را برای سرور عملیاتی اجرا نکنید.

## به‌روزرسانی به نسخه دیگر

برای به‌روزرسانی نیازی به کلون دوباره، تغییر دستور کلون یا دانلود دوباره کل پروژه نیست. در همان پوشه نصب اجرا کنید:

```bash
cd /opt/organlms
bash deploy/update.sh v1.1.0-rc.8
```

اسکریپت ابتدا پشتیبان می‌گیرد، سپس نسخه درخواستی را دریافت، تصویرها را بازسازی، migrationها را اجرا و سرویس‌ها را دوباره بالا می‌آورد.

- `git fetch` فقط فایل‌ها و commitهای تغییرکرده را می‌گیرد، نه کل پروژه را.
- داده‌های دیتابیس، فایل‌های آپلودی و تنظیمات در `.env` و volumeهای Docker می‌مانند و با به‌روزرسانی پاک نمی‌شوند.
- لایه‌های Docker بدون تغییر دوباره استفاده می‌شوند؛ فقط لایه‌های تغییرکرده دوباره ساخته می‌شوند.
- برای دیدن نسخه‌های موجود: `git tag -l "v*"` یا صفحه [Releases](https://github.com/MASolutionExpert/OrganLMS/releases).

هر مرحله، خطا و کد خروج در فایل لاگ زمان‌دار داخل `/var/log/organlms` ثبت می‌شود:

```bash
ls -lt /var/log/organlms
tail -f /var/log/organlms/update-20260712T101500Z.log
```

اگر به‌روزرسانی با خطا متوقف شود، اسکریپت نسخه قبلی را برمی‌گرداند و جزئیات خطا در لاگ ثبت می‌شود.

## بازگردانی پشتیبان

فایل دیتابیس با فرمت PostgreSQL custom و فایل رسانه با فرمت `tar.gz` ذخیره می‌شوند. بازگردانی باید روی سرور و پیش از بالا آمدن سرویس‌ها انجام شود تا داده ناقص وارد دیتابیس نشود.

---

# اجرای محلی

برای توسعه، Docker Compose نسخه توسعه را اجرا می‌کند:

```bash
cp .env.example .env
docker compose up --build
```

| سرویس | نشانی |
|---|---|
| رابط وب | `http://localhost:5173` |
| API | `http://localhost:8010/api/` |
| مستندات Swagger | `http://localhost:8010/api/docs/` |
| پنل Django | `http://localhost:8010/admin/` |

ساخت سازمان و مدیر اول:

```bash
docker compose exec backend python manage.py create_initial_organization \
  --name "My Academy" --slug "my-academy" \
  --admin-email "admin@example.com" --password "ChangeThisPassword123"
```

برای توسعه بدون Docker، Python 3.13، Node.js، PostgreSQL و Redis لازم است:

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm --prefix frontend ci
python manage.py migrate
python manage.py runserver
npm --prefix frontend run dev
```

---

# تنظیمات مهم

تمام تنظیمات از فایل `.env` یا متغیرهای محیطی خوانده می‌شوند. فایل تولیدی توسط نصب‌کننده با دسترسی `600` ساخته می‌شود.

| متغیر | کاربرد |
|---|---|
| `DOMAIN` | دامنه اصلی و نام سایت Caddy |
| `ACME_EMAIL` | ایمیل مدیریت گواهی TLS |
| `SECRET_KEY` | کلید امن Django؛ هرگز عمومی نشود |
| `DEBUG` | در تولید همیشه `False` |
| `ALLOWED_HOSTS` | دامنه‌های مجاز درخواست |
| `FRONTEND_URL` | آدرس عمومی رابط وب |
| `BACKEND_PUBLIC_URL` | آدرس عمومی API |
| `CSRF_TRUSTED_ORIGINS` | مبدأهای معتبر CSRF |
| `DB_*` | نام، کاربر، رمز، میزبان و پورت PostgreSQL |
| `REDIS_URL` | نشانی Redis برای cache |
| `CELERY_BROKER_URL` | نشانی Redis برای صف Celery |
| `USE_S3` | `True` برای S3 و `False` برای ذخیره محلی |
| `EMAIL_BACKEND` | روش ارسال ایمیل |
| `SECURE_HSTS_SECONDS` | مدت HSTS در محیط HTTPS |

مقادیر حساس را در Git یا Release قرار ندهید. فایل `.env` در `.gitignore` قرار دارد.

---

# ساختار پروژه

```text
.
├── accounts/          # کاربران، ورود، دعوت و رمز عبور
├── analytics/         # داشبوردها و محاسبه تحلیل روزانه
├── curriculum/        # دوره، ماژول، گام، تکلیف، آزمون و پیشرفت
├── gamification/      # امتیاز، سطح و گواهی
├── organizations/     # سازمان، دسته، عضو و سرویس اپراتور
├── rbac/              # نقش‌ها و کنترل دسترسی
├── lms_core/          # تنظیمات Django، Celery، ایمیل و URLها
├── frontend/          # رابط React و TypeScript
├── deploy/            # نصب سرور، Compose تولید، Caddy و پشتیبان
├── scripts/           # فرمان انتشار کنترل‌شده
├── Dockerfile         # تصویر backend
├── Dockerfile.web     # تصویر build و وب‌سرور frontend
└── docker-compose.yml # محیط توسعه
```

---

# تست و کنترل کیفیت

```bash
# backend
.venv/bin/python manage.py check
.venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python -m pytest -p no:cacheprovider

# frontend
cd frontend
npm ci
npm run lint
npm test
npm run build
```

---

# انتشار و شاخه‌ها

تنها شاخه توسعه و انتشار پروژه `main` است. شاخه دائمی جداگانه وجود ندارد.

1. تغییر تست‌شده روی `main` قرار می‌گیرد.
2. برای نسخه‌ای که هنوز تأیید نشده، تگ `vX.Y.Z-rc.N` ساخته می‌شود. GitHub آن را نارنجی و prerelease نشان می‌دهد.
3. پس از تست و تأیید کاربر، همان کد با تگ `vX.Y.Z` منتشر می‌شود. GitHub آن را سبز و Latest نشان می‌دهد و imageهای `:latest` ساخته می‌شوند.

انتشار pre-release:

```bash
bash scripts/release.sh prerelease 1.1.0
```

انتشار نسخه پایدار پس از تأیید:

```bash
RELEASE_APPROVED=1 bash scripts/release.sh stable 1.1.0
```

فرمان انتشار فقط روی `main` و در working tree تمیز اجرا می‌شود. CI نیز بررسی می‌کند که تگ فقط به کامیتی از `main` اشاره کند.

---

# مجوز

پروژه تحت مجوز [Apache License 2.0](LICENSE) منتشر شده است.
