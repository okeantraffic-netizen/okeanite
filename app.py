"""Okeanite: витрина + учёт действий клиентов + админка + бот (polling).
Отдельное приложение: своя база SQLite в /data, свой бот, свой .env.
"""
import asyncio, hashlib, hmac, json, logging, os, secrets, sqlite3, time, urllib.parse
from aiohttp import web, ClientSession, ClientTimeout

BOT_TOKEN = os.environ.get("BOT_TOKEN", "").strip()
ADMIN_IDS = {int(x) for x in os.environ.get("ADMIN_IDS", "").replace(" ", "").split(",") if x.isdigit()}
APP_URL = os.environ.get("APP_URL", "").strip().rstrip("/")
SITE = os.environ.get("SITE_DIR", "/app/site")
DB = os.environ.get("DB_PATH", "/data/okeanite.db")
QUIET_MIN = int(os.environ.get("NOLEAD_MIN", "20"))  # через сколько минут сообщать «собирал, но не оставил заявку»
REF_PCT = 10   # бонус пригласившему, % от первого заказа друга
FRIEND_PCT = 5  # скидка другу на первый заказ, %
TG_API = os.environ.get("TG_API", "https://api.telegram.org").rstrip("/")
BOT_USER = os.environ.get("BOT_USERNAME", "").strip().lstrip("@")  # узнаём через getMe, если пусто

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("okeanite")

# ---------- база ----------
def db():
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    return c

def init_db():
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    with db() as c:
        c.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS clients(
          id TEXT PRIMARY KEY, tg_id INTEGER, name TEXT, username TEXT,
          first_seen INTEGER, last_seen INTEGER, visits INTEGER DEFAULT 0,
          source TEXT, status TEXT DEFAULT 'new', last_action TEXT,
          has_lead INTEGER DEFAULT 0, builds INTEGER DEFAULT 0, nolead_sent INTEGER DEFAULT 0,
          last_build_ts INTEGER DEFAULT 0, secs INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS events(
          id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, ts INTEGER, type TEXT, data TEXT);
        CREATE INDEX IF NOT EXISTS ev_c ON events(client_id, ts);
        CREATE TABLE IF NOT EXISTS leads(
          id INTEGER PRIMARY KEY AUTOINCREMENT, client_id TEXT, ts INTEGER, kind TEXT, data TEXT);
        CREATE TABLE IF NOT EXISTS plans(
          client_id TEXT PRIMARY KEY, tg_id INTEGER, title TEXT, days TEXT, start TEXT,
          remind INTEGER DEFAULT 1, hour INTEGER DEFAULT 10, tz INTEGER DEFAULT 420, last_day TEXT DEFAULT '', ts INTEGER);
        CREATE TABLE IF NOT EXISTS rewards(
          id INTEGER PRIMARY KEY AUTOINCREMENT, referrer TEXT, friend TEXT UNIQUE, order_sum INTEGER,
          amount INTEGER, status TEXT DEFAULT 'due', ts INTEGER, paid_ts INTEGER);
        """)
        have = {r[1] for r in c.execute("PRAGMA table_info(clients)")}
        for col, typ in (("ref_code", "TEXT"), ("ref_by", "TEXT"), ("ref_ts", "INTEGER")):
            if col not in have:
                c.execute(f"ALTER TABLE clients ADD COLUMN {col} {typ}")
        c.execute("CREATE UNIQUE INDEX IF NOT EXISTS cl_ref ON clients(ref_code)")

# ---------- проверка Telegram initData ----------
def check_init(init_data: str, max_age=7 * 86400):
    if not init_data or not BOT_TOKEN:
        return None
    try:
        pairs = dict(urllib.parse.parse_qsl(init_data, keep_blank_values=True))
        h = pairs.pop("hash", "")
        check = "\n".join(f"{k}={pairs[k]}" for k in sorted(pairs))
        secret = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
        calc = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(calc, h):
            return None
        if time.time() - int(pairs.get("auth_date", "0")) > max_age:
            return None
        u = json.loads(pairs.get("user", "{}"))
        if not u.get("id"):
            return None
        u["_start"] = pairs.get("start_param", "")
        return u
    except Exception:
        return None

def ident(body):
    """Клиент по Telegram (если открыл через бота) или гость по id сессии."""
    u = check_init(body.get("init", ""))
    if u:
        name = " ".join(x for x in [u.get("first_name", ""), u.get("last_name", "")] if x).strip()
        return f"tg:{u['id']}", u["id"], name or "Без имени", u.get("username", ""), u.get("_start", "")
    sid = str(body.get("sid", ""))[:40]
    if not sid.isalnum():
        return None, None, None, None, None
    return f"g:{sid}", None, "Гость", "", ""

# ---------- что писать в «последнее действие» ----------
def describe(t, d):
    d = d or {}
    if t == "open": return "Открыл(а) витрину" + (f" · {d.get('src')}" if d.get("src") else "")
    if t == "view": return f"Вкладка «{d.get('name', '')}»"
    if t == "app": return f"Смотрел(а) пример {d.get('name', '')}" + (f" · {fmt_sec(d.get('sec'))}" if d.get("sec") else "")
    if t == "calc": return f"Калькулятор: {d.get('pkg', '')} {d.get('price', '')}".strip()
    if t == "genopen": return "Открыл(а) конструктор"
    if t == "gen": return f"Конструктор: {d.get('nn', '')} · шаблон «{d.get('tn', '')}»"
    if t == "photos": return f"Загрузил(а) фото: {d.get('n', 0)}"
    if t == "logo": return "Загрузил(а) логотип"
    if t == "click": return f"Нажал(а) «{d.get('label', '')}»"
    if t == "lead": return "Оставил(а) заявку"
    if t == "tool":
        k = d.get("k")
        if k == "plan": return f"Составил(а) контент-план · {d.get('n', '')} · {d.get('g', '')}"
        return {"oplan": "Открыл(а) контент-план", "ohooks": "Смотрел(а) хуки для рилс", "otexts": "Смотрел(а) тексты акций", "ocar": "Открыл(а) генератор каруселей", "carph": "Загрузил(а) фото для карусели", "carv": "Листал(а) варианты карусели", "cardl": "Скачал(а) карусель", "carsent": "Отправил(а) себе карусель", "copy": "Скопировал(а) текст", "copyplan": "Скопировал(а) контент-план", "text": "Листал(а) тексты"}.get(k, "Полезное")
    if t == "carsent": return f"Сделал(а) карусель · {d.get('title', '')} · слайдов: {d.get('n', '')}"
    if t == "plansent": return f"Отправил(а) себе контент-план · {d.get('title', '')}" + (f" · напоминания в {d.get('hour')}:00" if d.get('remind') else "")
    if t == "payout": return f"Запросил(а) бонус {d.get('how', '')}"
    if t == "bonus": return "Вкладка «Бонусы»"
    return t

def fmt_sec(s):
    try: s = int(s)
    except Exception: return ""
    return f"{s // 60}:{s % 60:02d}" if s >= 60 else f"{s} сек"

# ---------- рекомендации ----------
def ref_code_of(c, cid):
    row = c.execute("SELECT ref_code FROM clients WHERE id=?", (cid,)).fetchone()
    if row and row["ref_code"]:
        return row["ref_code"]
    for _ in range(10):
        code = "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(6))
        try:
            c.execute("UPDATE clients SET ref_code=? WHERE id=?", (code, cid))
            return code
        except sqlite3.IntegrityError:
            continue
    return ""

def attach_ref(c, cid, src, now):
    """Друг пришёл по ссылке r_<код>: запоминаем, кто пригласил. Возвращает пригласившего, если привязали впервые."""
    src = str(src or "")
    if not src.startswith("r_"):
        return None
    ref = c.execute("SELECT * FROM clients WHERE ref_code=?", (src[2:20],)).fetchone()
    me = c.execute("SELECT ref_by, has_lead FROM clients WHERE id=?", (cid,)).fetchone()
    if not ref or not me or ref["id"] == cid or me["ref_by"] or me["has_lead"]:
        return None
    c.execute("UPDATE clients SET ref_by=?, ref_ts=? WHERE id=?", (ref["id"], now, cid))
    return ref

def money(n):
    return "$" + f"{int(n):,}".replace(",", " ")

# ---------- бот ----------
BOT_DESC = ("Okeanite — реклама и приложения для бизнеса.\n\n"
            "Мы делаем две вещи:\n\n"
            "1. Реклама и ведение соцсетей. Настраиваем рекламу, ведём страницы бизнеса и приводим новых клиентов каждый месяц.\n\n"
            "2. Приложения в Telegram. Создаём приложение для вашего бизнеса: запись и бронирование, оплата, бонусы и уведомления клиентам.\n\n"
            "Нажмите «Старт», а затем «Открыть Okeanite». Внутри примеры работ, сборка приложения на ваших фото и цены.")
BOT_ABOUT = "Реклама и создание приложений для салонов, вилл, ресторанов и проката. Примеры и цена — внутри."
http: ClientSession | None = None

async def tg(method, **payload):
    if not BOT_TOKEN or http is None:
        return None
    payload = {k: v for k, v in payload.items() if v is not None}
    try:
        async with http.post(f"{TG_API}/bot{BOT_TOKEN}/{method}", json=payload) as r:
            j = await r.json()
            if not j.get("ok"):
                log.warning("tg %s: %s", method, j.get("description"))
            return j
    except Exception as e:
        log.warning("tg %s error: %s", method, e)
        return None

def esc(s):
    return str(s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

def write_btn(c):
    if c["username"]:
        return {"text": "Написать", "url": f"https://t.me/{c['username']}"}
    if c["tg_id"]:
        return {"text": "Написать", "url": f"tg://user?id={c['tg_id']}"}
    return None

async def notify_admins(text, client_row):
    kb = []
    if APP_URL:
        kb.append({"text": "Открыть в админке", "web_app": {"url": f"{APP_URL}/?admin={urllib.parse.quote(client_row['id'], safe='')}"}})
    wb = write_btn(client_row)
    if wb: kb.append(wb)
    for a in ADMIN_IDS:
        await tg("sendMessage", chat_id=a, text=text, parse_mode="HTML",
                 reply_markup={"inline_keyboard": [kb]} if kb else None)

def summary(cid):
    with db() as c:
        cl = c.execute("SELECT * FROM clients WHERE id=?", (cid,)).fetchone()
        evs = c.execute("SELECT type,data FROM events WHERE client_id=? ORDER BY ts", (cid,)).fetchall()
    apps, tpls, last_gen = [], [], None
    for e in evs:
        d = json.loads(e["data"] or "{}")
        if e["type"] == "app" and d.get("name") and d["name"] not in apps: apps.append(d["name"])
        if e["type"] == "gen":
            last_gen = d
            if d.get("tn") and d["tn"] not in tpls: tpls.append(d["tn"])
    return cl, apps, tpls, last_gen

async def bot_loop():
    if not BOT_TOKEN:
        log.warning("BOT_TOKEN пуст — бот не запущен")
        return
    global BOT_USER
    if not BOT_USER:
        me = await tg("getMe")
        BOT_USER = ((me or {}).get("result") or {}).get("username", "")
    await tg("setMyDescription", description=BOT_DESC)
    await tg("setMyShortDescription", short_description=BOT_ABOUT)
    if APP_URL:
        await tg("setChatMenuButton", menu_button={"type": "web_app", "text": "Okeanite", "web_app": {"url": APP_URL}})
    off = 0
    while True:
        try:
            async with http.get(f"{TG_API}/bot{BOT_TOKEN}/getUpdates",
                                params={"timeout": 50, "offset": off, "allowed_updates": json.dumps(["message", "callback_query"])},
                                timeout=ClientTimeout(total=70)) as r:
                j = await r.json()
            for u in j.get("result", []):
                off = u["update_id"] + 1
                if u.get("callback_query"):
                    try:
                        await on_callback(u["callback_query"])
                    except Exception as e:
                        log.warning("callback: %s", e)
                    continue
                m = u.get("message") or {}
                txt = (m.get("text") or "").strip()
                chat = (m.get("chat") or {}).get("id")
                if not chat or not txt.startswith("/start"):
                    continue
                src = txt[6:].strip()[:32]
                if src.startswith("r_"):
                    fr = m.get("from") or {}
                    name = " ".join(x for x in [fr.get("first_name", ""), fr.get("last_name", "")] if x).strip() or "Без имени"
                    now = int(time.time())
                    with db() as c:
                        touch(c, f"tg:{chat}", chat, name, fr.get("username", ""), src, now)
                        ref = attach_ref(c, f"tg:{chat}", src, now)
                    if ref:
                        await ref_opened(ref)
                url = APP_URL + (f"/?src={urllib.parse.quote(src)}" if src else "/")
                await tg("sendMessage", chat_id=chat,
                         text="Okeanite — Telegram-приложения и реклама для бизнеса.\nНажмите кнопку, чтобы открыть приложение 👇",
                         reply_markup={"inline_keyboard": [[{"text": "Открыть Okeanite", "web_app": {"url": url}}]]})
        except asyncio.CancelledError:
            raise
        except Exception as e:
            log.warning("polling: %s", e)
            await asyncio.sleep(5)

async def ref_opened(ref):
    if ref["tg_id"]:
        await tg("sendMessage", chat_id=ref["tg_id"], parse_mode="HTML",
                 text="🎁 <b>По вашей ссылке перешёл новый человек</b>\nКогда он оставит заявку и оплатит заказ, бонус начислится вам.")

# ---------- контент-план: отправка в чат и напоминания ----------
def plan_chunks(title, days):
    head = f"📅 <b>Ваш контент-план · {esc(title)}</b>\n\n"
    out, cur = [], head
    for d in days:
        line = f"<b>{esc(d.get('n'))} {esc(d.get('w'))}</b> · {esc(d.get('f'))}\n{esc(d.get('t'))}\n<i>{esc(d.get('h'))}</i>\n\n"
        if len(cur) + len(line) > 3800:
            out.append(cur); cur = ""
        cur += line
    out.append(cur + "Весь план сохранён в этом чате ↑")
    return out

def plan_kb(remind):
    row = [{"text": "Открыть «Полезное»", "web_app": {"url": APP_URL + "/#tools"}}] if APP_URL else []
    row2 = [{"text": "Отключить напоминания" if remind else "Включить напоминания", "callback_data": "poff" if remind else "pon"}]
    return {"inline_keyboard": [r for r in (row, row2) if r]}

async def on_callback(cq):
    data = cq.get("data") or ""
    fr = cq.get("from") or {}
    uid = fr.get("id")
    msg = cq.get("message") or {}
    note = ""
    if uid and data in ("poff", "pon"):
        on = 1 if data == "pon" else 0
        with db() as c:
            c.execute("UPDATE plans SET remind=? WHERE tg_id=?", (on, uid))
        note = "Напоминания включены" if on else "Напоминания отключены"
        if msg.get("message_id"):
            await tg("editMessageReplyMarkup", chat_id=msg["chat"]["id"], message_id=msg["message_id"], reply_markup=plan_kb(on))
    elif data == "pdone":
        note = "Отлично! Так держать 💪"
        if msg.get("message_id"):
            kb = {"inline_keyboard": [[{"text": "✓ Сделано", "callback_data": "noop"}]]}
            await tg("editMessageReplyMarkup", chat_id=msg["chat"]["id"], message_id=msg["message_id"], reply_markup=kb)
    await tg("answerCallbackQuery", callback_query_id=cq.get("id"), text=note)

async def remind_loop():
    """Раз в минуту: у кого включены напоминания и наступил их час — шлём тему дня."""
    import datetime as dt
    while True:
        await asyncio.sleep(60)
        try:
            now = dt.datetime.utcnow()
            with db() as c:
                rows = c.execute("SELECT * FROM plans WHERE remind=1").fetchall()
            for r in rows:
                loc = now + dt.timedelta(minutes=r["tz"] or 0)
                today = loc.date().isoformat()
                if loc.hour != r["hour"] or r["last_day"] == today:
                    continue
                days = json.loads(r["days"] or "[]")
                idx = (loc.date() - dt.date.fromisoformat(r["start"])).days
                with db() as c:
                    c.execute("UPDATE plans SET last_day=? WHERE client_id=?", (today, r["client_id"]))
                if idx < 0:
                    continue
                if idx >= len(days):
                    with db() as c:
                        c.execute("UPDATE plans SET remind=0 WHERE client_id=?", (r["client_id"],))
                    kb = [[{"text": "Новый план", "web_app": {"url": APP_URL + "/#tools"}}], [{"text": "Отдать ведение", "web_app": {"url": APP_URL + "/#start"}}]] if APP_URL else []
                    await tg("sendMessage", chat_id=r["tg_id"], parse_mode="HTML",
                             text="🎉 <b>План на месяц закончился!</b>\nМожно составить новый — или отдать ведение специалисту.",
                             reply_markup={"inline_keyboard": kb} if kb else None)
                    continue
                d = days[idx]
                txt = (f"☀️ <b>Сегодня по плану · {esc(d.get('f'))}</b>\n{esc(d.get('t'))}\n\n"
                       f"<b>Как снять:</b> {esc(d.get('h'))}\n\n<i>День {idx + 1} из {len(days)}</i>")
                kb = {"inline_keyboard": [[{"text": "Готово ✓", "callback_data": "pdone"}],
                                          [{"text": "Хуки для рилс", "web_app": {"url": APP_URL + "/#tools"}}] if APP_URL else [],
                                          [{"text": "Отключить напоминания", "callback_data": "poff"}]]}
                kb["inline_keyboard"] = [x for x in kb["inline_keyboard"] if x]
                await tg("sendMessage", chat_id=r["tg_id"], parse_mode="HTML", text=txt, reply_markup=kb)
        except Exception as e:
            log.warning("remind: %s", e)

async def nolead_loop():
    """Раз в минуту: кто собирал приложение, но заявку не оставил — один пуш админу."""
    while True:
        await asyncio.sleep(60)
        try:
            lim = int(time.time()) - QUIET_MIN * 60
            with db() as c:
                rows = c.execute("SELECT id FROM clients WHERE builds>0 AND has_lead=0 AND nolead_sent=0 AND last_build_ts>0 AND last_build_ts<?", (lim,)).fetchall()
            for r in rows:
                cl, apps, tpls, g = summary(r["id"])
                with db() as c:
                    c.execute("UPDATE clients SET nolead_sent=1 WHERE id=?", (r["id"],))
                who = esc(cl["name"]) + (f" · @{esc(cl['username'])}" if cl["username"] else "")
                txt = (f"🔔 <b>Собирал(а), но не оставил(а) заявку</b>\n{who}\n"
                       f"{esc(g.get('nn', '')) if g else ''} · шаблоны: {esc(', '.join(tpls))}")
                await notify_admins(txt, cl)
        except Exception as e:
            log.warning("nolead: %s", e)

# ---------- API ----------
async def read_json(req):
    if req.content_length and req.content_length > 40000:
        raise web.HTTPRequestEntityTooLarge(max_size=40000, actual_size=req.content_length)
    try:
        return await req.json()
    except Exception:
        raise web.HTTPBadRequest()

def touch(c, cid, tg_id, name, username, src, now):
    row = c.execute("SELECT id FROM clients WHERE id=?", (cid,)).fetchone()
    if row:
        c.execute("UPDATE clients SET last_seen=?, name=COALESCE(NULLIF(?,''),name), username=COALESCE(NULLIF(?,''),username) WHERE id=?",
                  (now, name if tg_id else "", username, cid))
    else:
        c.execute("INSERT INTO clients(id,tg_id,name,username,first_seen,last_seen,source) VALUES(?,?,?,?,?,?,?)",
                  (cid, tg_id, name, username, now, now, src or ""))

BOT_UA = ("bot", "crawl", "spider", "slurp", "headless", "preview", "scan", "python-", "curl", "wget", "go-http", "facebookexternal", "lighthouse")

def is_bot(req):
    ua = (req.headers.get("User-Agent") or "").lower()
    return not ua or any(x in ua for x in BOT_UA)

async def api_ev(req):
    if is_bot(req):
        return web.json_response({"ok": True})
    b = await read_json(req)
    cid, tg_id, name, username, start = ident(b)
    if not cid:
        return web.json_response({"ok": False})
    if tg_id and int(tg_id) in ADMIN_IDS:
        return web.json_response({"ok": True})
    evs = b.get("evs") or []
    if not isinstance(evs, list):
        return web.json_response({"ok": False})
    now = int(time.time())
    with db() as c:
        src = ""
        for e in evs[:40]:
            if isinstance(e, dict) and e.get("t") == "open":
                src = str((e.get("d") or {}).get("src") or start or "")[:40]
        touch(c, cid, tg_id, name, username, src, now)
        if src:
            ref = attach_ref(c, cid, src, now)
            if ref:
                asyncio.create_task(ref_opened(ref))
            if ref or not src.startswith("r_"):
                c.execute("UPDATE clients SET source=COALESCE(NULLIF(source,''),?) WHERE id=?", (src, cid))
        for e in evs[:40]:
            if not isinstance(e, dict): continue
            t = str(e.get("t", ""))[:16]
            d = e.get("d") if isinstance(e.get("d"), dict) else {}
            ts = int(e.get("ts") or now)
            ts = ts if abs(ts - now) < 86400 else now
            data = json.dumps(d, ensure_ascii=False)[:3000]
            c.execute("INSERT INTO events(client_id,ts,type,data) VALUES(?,?,?,?)", (cid, ts, t, data))
            if t != "ping":
                c.execute("UPDATE clients SET last_action=? WHERE id=?", (describe(t, d), cid))
            if t == "open":
                c.execute("UPDATE clients SET visits=visits+1 WHERE id=?", (cid,))
            if t == "gen":
                c.execute("UPDATE clients SET builds=builds+1, last_build_ts=? WHERE id=?", (ts, cid))
            if t == "ping":
                c.execute("UPDATE clients SET secs=secs+? WHERE id=?", (min(int(d.get("s") or 0), 120), cid))
    return web.json_response({"ok": True})

async def api_lead(req):
    b = await read_json(req)
    cid, tg_id, name, username, start = ident(b)
    if not cid:
        return web.json_response({"ok": False})
    kind = str(b.get("kind", "form"))[:20]
    d = b.get("d") if isinstance(b.get("d"), dict) else {}
    now = int(time.time())
    with db() as c:
        touch(c, cid, tg_id, name, username, start, now)
        c.execute("INSERT INTO leads(client_id,ts,kind,data) VALUES(?,?,?,?)", (cid, now, kind, json.dumps(d, ensure_ascii=False)[:6000]))
        c.execute("INSERT INTO events(client_id,ts,type,data) VALUES(?,?,?,?)", (cid, now, "lead", json.dumps({"kind": kind}, ensure_ascii=False)))
        c.execute("UPDATE clients SET has_lead=1, last_action=?, status=CASE WHEN status='client' THEN status ELSE 'new' END WHERE id=?", ("Оставил(а) заявку", cid))
    cl, apps, tpls, g = summary(cid)
    who = esc(cl["name"]) + (f" · @{esc(cl['username'])}" if cl["username"] else "")
    lines = [f"🔔 <b>Новая заявка</b> · {esc({'constructor': 'конструктор', 'form': 'концепт', 'audit': 'мини-разбор'}.get(kind, kind))}", who]
    mins = round((cl["secs"] or 0) / 60)
    stat = [f"{mins} мин на витрине" if mins else "", f"сборок: {cl['builds']}" if cl["builds"] else ""]
    if any(stat):
        lines.append(" · ".join(x for x in stat if x))
    if kind == "constructor" and d.get("s"):
        s = d["s"]
        lines.append(f"Выбрал(а): {esc(s.get('nn', ''))} · шаблон «{esc(s.get('tn', ''))}»" + (f" · {esc(s.get('name'))}" if s.get("name") else ""))
    for k, lab in (("name", "Имя"), ("biz", "Бизнес"), ("link", "Ссылка"), ("want", "Хочет"), ("budget", "Бюджет")):
        if kind != "constructor" and d.get(k):
            lines.append(f"{lab}: {esc(str(d[k])[:200])}")
    if apps:
        lines.append("Смотрел(а): " + esc(", ".join(apps[:5])))
    if cl["ref_by"]:
        with db() as c:
            ref = c.execute("SELECT * FROM clients WHERE id=?", (cl["ref_by"],)).fetchone()
            first = c.execute("SELECT COUNT(*) FROM leads WHERE client_id=?", (cid,)).fetchone()[0] == 1
        if ref:
            lines.insert(1, f"🎁 По рекомендации · пригласил(а) {esc(ref['name'])}" + (f" @{esc(ref['username'])}" if ref["username"] else "") + f"\nСкидка другу −{FRIEND_PCT}%, бонус {REF_PCT}% после оплаты")
            if first and ref["tg_id"]:
                asyncio.create_task(tg("sendMessage", chat_id=ref["tg_id"], parse_mode="HTML",
                                       text="🎁 <b>Друг оставил заявку</b>\nБонус начислим после оплаты заказа."))
    asyncio.create_task(notify_admins("\n".join(lines), cl))
    if tg_id:
        asyncio.create_task(tg("sendMessage", chat_id=tg_id, text="Спасибо! Заявка у меня. Напишу вам здесь, в Telegram, в ближайшее время."))
    return web.json_response({"ok": True})

def ref_stats(c, cid):
    friends = c.execute("SELECT id,name,has_lead,builds FROM clients WHERE ref_by=? ORDER BY ref_ts DESC", (cid,)).fetchall()
    rw = {r["friend"]: r for r in c.execute("SELECT * FROM rewards WHERE referrer=?", (cid,)).fetchall()}
    out = []
    for f in friends:
        r = rw.get(f["id"])
        if r:
            out.append({"name": f["name"], "s": "paid" if r["status"] == "paid" else "due", "txt": f"Заказ {money(r['order_sum'])}", "amt": r["amount"]})
        elif f["has_lead"]:
            out.append({"name": f["name"], "s": "lead", "txt": "Оставил(а) заявку · ждём оплату"})
        else:
            out.append({"name": "Гость", "s": "look", "txt": "Открыл(а) витрину" + (f" · собрал(а) шаблонов: {f['builds']}" if f["builds"] else "")})
    due = sum(r["amount"] for r in rw.values() if r["status"] == "due")
    paid = sum(r["amount"] for r in rw.values() if r["status"] == "paid")
    return {"opened": len(friends), "leads": sum(1 for f in friends if f["has_lead"]), "earned": due + paid, "due": due, "paid": paid, "friends": out}

async def api_ref(req):
    b = await read_json(req)
    cid, tg_id, name, username, start = ident(b)
    if not tg_id:
        return web.json_response({"ok": False, "tg": False})
    now = int(time.time())
    with db() as c:
        touch(c, cid, tg_id, name, username, start, now)
        if b.get("a") == "payout":
            st = ref_stats(c, cid)
            cl = c.execute("SELECT * FROM clients WHERE id=?", (cid,)).fetchone()
            if st["due"] <= 0:
                return web.json_response({"ok": False})
            how = "деньгами" if b.get("how") == "cash" else "в счёт своих услуг"
            c.execute("INSERT INTO events(client_id,ts,type,data) VALUES(?,?,?,?)", (cid, now, "payout", json.dumps({"how": how, "sum": st["due"]}, ensure_ascii=False)))
            asyncio.create_task(notify_admins(f"🎁 <b>Запрос бонуса {money(st['due'])}</b> · {how}\n{esc(cl['name'])}" + (f" · @{esc(cl['username'])}" if cl["username"] else ""), cl))
            return web.json_response({"ok": True})
        code = ref_code_of(c, cid)
        st = ref_stats(c, cid)
    link = f"https://t.me/{BOT_USER}?start=r_{code}" if BOT_USER and code else ""
    return web.json_response({"ok": True, "tg": True, "link": link, "pct": REF_PCT, "fpct": FRIEND_PCT, **st})

async def api_tool(req):
    b = await read_json(req)
    cid, tg_id, name, username, start = ident(b)
    if not tg_id:
        return web.json_response({"ok": False, "tg": False})
    if b.get("a") != "plan":
        return web.json_response({"ok": False}, status=400)
    import datetime as dt
    days = []
    for d in (b.get("days") or [])[:31]:
        if isinstance(d, dict):
            days.append({k: str(d.get(k, ""))[:220] for k in ("n", "w", "f", "t", "h")})
    if not days:
        return web.json_response({"ok": False}, status=400)
    title = str(b.get("title", ""))[:80]
    try:
        hour = max(0, min(23, int(b.get("hour", 10))))
        tz = max(-720, min(840, int(b.get("tz", 420))))
    except Exception:
        hour, tz = 10, 420
    remind = 1 if b.get("remind") else 0
    now = int(time.time())
    startd = ((dt.datetime.utcnow() + dt.timedelta(minutes=tz)).date() + dt.timedelta(days=1)).isoformat()
    with db() as c:
        touch(c, cid, tg_id, name, username, start, now)
        c.execute("INSERT OR REPLACE INTO plans(client_id,tg_id,title,days,start,remind,hour,tz,last_day,ts) VALUES(?,?,?,?,?,?,?,?,'',?)",
                  (cid, tg_id, title, json.dumps(days, ensure_ascii=False), startd, remind, hour, tz, now))
        c.execute("INSERT INTO events(client_id,ts,type,data) VALUES(?,?,?,?)", (cid, now, "plansent", json.dumps({"title": title, "remind": remind, "hour": hour}, ensure_ascii=False)))
        c.execute("UPDATE clients SET last_action=? WHERE id=?", (f"Отправил(а) себе контент-план · {title}", cid))
    parts = plan_chunks(title, days)
    for i, t in enumerate(parts):
        r = await tg("sendMessage", chat_id=tg_id, parse_mode="HTML", text=t, reply_markup=plan_kb(remind) if i == len(parts) - 1 else None)
        if not (r or {}).get("ok", True) is True and i == 0:
            return web.json_response({"ok": False})
    if remind:
        await tg("sendMessage", chat_id=tg_id, text=f"⏰ Напоминания включены: каждый день в {hour}:00 пришлю тему дня и подсказку, что снять. Начинаем завтра.")
    return web.json_response({"ok": True})

async def tg_media(chat_id, imgs, caption=""):
    """Отправить до 10 фото одним альбомом (multipart)."""
    if not BOT_TOKEN or http is None:
        return {"ok": True}
    from aiohttp import FormData
    fd = FormData()
    fd.add_field("chat_id", str(chat_id))
    media = []
    for i, raw in enumerate(imgs):
        media.append({"type": "photo", "media": f"attach://p{i}", **({"caption": caption} if i == 0 and caption else {})})
        fd.add_field(f"p{i}", raw, filename=f"slide{i + 1}.jpg", content_type="image/jpeg")
    fd.add_field("media", json.dumps(media, ensure_ascii=False))
    try:
        async with http.post(f"{TG_API}/bot{BOT_TOKEN}/sendMediaGroup", data=fd, timeout=ClientTimeout(total=90)) as r:
            j = await r.json()
            if not j.get("ok"):
                log.warning("sendMediaGroup: %s", j.get("description"))
            return j
    except Exception as e:
        log.warning("sendMediaGroup: %s", e)
        return {"ok": False}

async def api_carousel(req):
    if req.content_length and req.content_length > 11 * 1024 * 1024:
        return web.json_response({"ok": False, "err": "big"}, status=413)
    try:
        b = await req.json()
    except Exception:
        return web.json_response({"ok": False}, status=400)
    cid, tg_id, name, username, start = ident(b)
    if not tg_id:
        return web.json_response({"ok": False, "tg": False})
    import base64
    imgs = []
    for u in (b.get("imgs") or [])[:10]:
        if isinstance(u, str) and u.startswith("data:image/jpeg;base64,"):
            try:
                raw = base64.b64decode(u.split(",", 1)[1], validate=True)
            except Exception:
                continue
            if raw[:3] == b"\xff\xd8\xff" and len(raw) < 2_500_000:
                imgs.append(raw)
    if len(imgs) < 2:
        return web.json_response({"ok": False}, status=400)
    now = int(time.time())
    title = str(b.get("title", ""))[:100]
    with db() as c:
        touch(c, cid, tg_id, name, username, start, now)
        n = c.execute("SELECT COUNT(*) FROM events WHERE client_id=? AND type='carsent' AND ts>?", (cid, now - 86400)).fetchone()[0]
        if n >= 15:
            return web.json_response({"ok": False, "err": "limit"})
        c.execute("INSERT INTO events(client_id,ts,type,data) VALUES(?,?,?,?)", (cid, now, "carsent", json.dumps({"title": title, "n": len(imgs)}, ensure_ascii=False)))
        c.execute("UPDATE clients SET last_action=? WHERE id=?", (f"Сделал(а) карусель · {title}", cid))
    r = await tg_media(tg_id, imgs, f"Ваша карусель · {title}\nСохраните фото и публикуйте в этом порядке.")
    if not (r or {}).get("ok"):
        return web.json_response({"ok": False})
    return web.json_response({"ok": True})

def admin_of(b):
    u = check_init(b.get("init", ""), max_age=2 * 86400)
    return u if u and int(u["id"]) in ADMIN_IDS else None

async def api_admin(req):
    b = await read_json(req)
    if not admin_of(b):
        return web.json_response({"ok": False}, status=403)
    act = b.get("a")
    now = int(time.time())
    with db() as c:
        if act == "me":
            return web.json_response({"ok": True})
        if act == "list":
            day = now - 86400
            k = {
                "today": c.execute("SELECT COUNT(*) FROM clients WHERE last_seen>? AND (id LIKE 'tg:%' OR has_lead=1 OR EXISTS(SELECT 1 FROM events e WHERE e.client_id=clients.id AND e.type NOT IN ('open','ping')))", (day,)).fetchone()[0],
                "built": c.execute("SELECT COUNT(*) FROM clients WHERE builds>0 AND last_seen>?", (day,)).fetchone()[0],
                "leads": c.execute("SELECT COUNT(*) FROM leads WHERE ts>?", (day,)).fetchone()[0],
            }
            act = "(id LIKE 'tg:%' OR has_lead=1 OR EXISTS(SELECT 1 FROM events e WHERE e.client_id=clients.id AND e.type NOT IN ('open','ping')))"
            rows = c.execute(f"SELECT id,name,username,last_seen,status,last_action,has_lead,builds,visits,source FROM clients WHERE {act} ORDER BY last_seen DESC LIMIT 300").fetchall()
            hidden = c.execute(f"SELECT COUNT(*) FROM clients WHERE NOT {act} AND last_seen>?", (day,)).fetchone()[0]
            return web.json_response({"ok": True, "k": k, "hidden": hidden, "rows": [dict(r) for r in rows]})
        if act == "client":
            cid = str(b.get("id", ""))[:60]
            cl = c.execute("SELECT * FROM clients WHERE id=?", (cid,)).fetchone()
            if not cl:
                return web.json_response({"ok": False}, status=404)
            evs = c.execute("SELECT ts,type,data FROM events WHERE client_id=? ORDER BY ts DESC LIMIT 400", (cid,)).fetchall()
            leads = c.execute("SELECT ts,kind,data FROM leads WHERE client_id=? ORDER BY ts DESC", (cid,)).fetchall()
            ref = None
            if cl["ref_by"]:
                rb = c.execute("SELECT id,name,username FROM clients WHERE id=?", (cl["ref_by"],)).fetchone()
                rw = c.execute("SELECT order_sum,amount,status FROM rewards WHERE friend=?", (cid,)).fetchone()
                ref = {"by": dict(rb) if rb else None, "rw": dict(rw) if rw else None, "pct": REF_PCT, "fpct": FRIEND_PCT}
            st = ref_stats(c, cid)
            mine = {k: st[k] for k in ("opened", "leads", "due", "paid")} if st["opened"] else None
            return web.json_response({"ok": True, "c": dict(cl), "ref": ref, "mine": mine,
                                      "evs": [{"ts": e["ts"], "t": e["type"], "d": json.loads(e["data"] or "{}")} for e in evs][::-1],
                                      "leads": [{"ts": l["ts"], "kind": l["kind"], "d": json.loads(l["data"] or "{}")} for l in leads]})
        if act == "refs":
            rows = c.execute("""SELECT r.id, r.name, r.username, COUNT(f.id) AS invited, SUM(f.has_lead) AS leads,
                (SELECT COUNT(*) FROM rewards w WHERE w.referrer=r.id) AS orders,
                (SELECT COALESCE(SUM(amount),0) FROM rewards w WHERE w.referrer=r.id AND w.status='due') AS due,
                (SELECT COALESCE(SUM(amount),0) FROM rewards w WHERE w.referrer=r.id AND w.status='paid') AS paid
                FROM clients r JOIN clients f ON f.ref_by=r.id GROUP BY r.id ORDER BY due DESC, invited DESC""").fetchall()
            k = {"opened": c.execute("SELECT COUNT(*) FROM clients WHERE ref_by IS NOT NULL").fetchone()[0],
                 "orders": c.execute("SELECT COUNT(*) FROM rewards").fetchone()[0],
                 "due": c.execute("SELECT COALESCE(SUM(amount),0) FROM rewards WHERE status='due'").fetchone()[0]}
            return web.json_response({"ok": True, "k": k, "rows": [dict(r) for r in rows]})
        if act == "credit":
            fid = str(b.get("id", ""))[:60]
            try:
                total = int(float(b.get("sum") or 0))
            except Exception:
                total = 0
            f = c.execute("SELECT * FROM clients WHERE id=?", (fid,)).fetchone()
            if not f or not f["ref_by"] or total <= 0 or total > 1000000:
                return web.json_response({"ok": False}, status=400)
            if c.execute("SELECT 1 FROM rewards WHERE friend=?", (fid,)).fetchone():
                return web.json_response({"ok": False, "err": "already"}, status=409)
            amt = round(total * REF_PCT / 100)
            c.execute("INSERT INTO rewards(referrer,friend,order_sum,amount,status,ts) VALUES(?,?,?,?,'due',?)", (f["ref_by"], fid, total, amt, now))
            c.execute("UPDATE clients SET status='client' WHERE id=?", (fid,))
            ref = c.execute("SELECT * FROM clients WHERE id=?", (f["ref_by"],)).fetchone()
            if ref and ref["tg_id"]:
                asyncio.create_task(tg("sendMessage", chat_id=ref["tg_id"], parse_mode="HTML",
                    text=f"🎁 <b>Бонус начислен: {money(amt)}</b>\n{esc(f['name'])} оплатил(а) заказ. Спасибо за рекомендацию!",
                    reply_markup={"inline_keyboard": [[{"text": "Мои приглашения", "web_app": {"url": APP_URL + "/#bonus"}}]]} if APP_URL else None))
            return web.json_response({"ok": True, "amount": amt})
        if act == "paid":
            rid = str(b.get("id", ""))[:60]
            s = c.execute("SELECT COALESCE(SUM(amount),0) FROM rewards WHERE referrer=? AND status='due'", (rid,)).fetchone()[0]
            if s <= 0:
                return web.json_response({"ok": False}, status=400)
            c.execute("UPDATE rewards SET status='paid', paid_ts=? WHERE referrer=? AND status='due'", (now, rid))
            ref = c.execute("SELECT * FROM clients WHERE id=?", (rid,)).fetchone()
            if ref and ref["tg_id"]:
                asyncio.create_task(tg("sendMessage", chat_id=ref["tg_id"], parse_mode="HTML", text=f"🎁 <b>Бонус {money(s)} выплачен</b>\nСпасибо, что рекомендуете Okeanite!"))
            return web.json_response({"ok": True})
        if act == "status":
            st = b.get("st")
            if st in ("new", "work", "client", "none"):
                c.execute("UPDATE clients SET status=? WHERE id=?", (st, str(b.get("id", ""))[:60]))
            return web.json_response({"ok": True})
    return web.json_response({"ok": False}, status=400)

# ---------- статика ----------
TEXT_TYPES = {".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml"}
_gz = {}

def text_file(path):
    """Текстовые файлы витрины отдаём сжатыми (gzip) — в Telegram открывается заметно быстрее."""
    if path == "/":
        path = "/index.html"
    ext = os.path.splitext(path)[1].lower()
    if ext not in TEXT_TYPES or ".." in path:
        return None
    full = os.path.realpath(os.path.join(SITE, path.lstrip("/")))
    if not full.startswith(os.path.realpath(SITE) + os.sep) or not os.path.isfile(full):
        return None
    m = os.path.getmtime(full)
    hit = _gz.get(full)
    if not hit or hit[0] != m:
        import gzip
        raw = open(full, "rb").read()
        hit = (m, raw, gzip.compress(raw, 6))
        _gz[full] = hit
    return TEXT_TYPES[ext], hit[1], hit[2]

@web.middleware
async def headers(req, handler):
    tf = text_file(req.path) if req.method == "GET" and not req.path.startswith("/api/") else None
    if tf:
        ctype, raw, gz = tf
        if "gzip" in req.headers.get("Accept-Encoding", ""):
            resp = web.Response(body=gz, content_type=ctype, charset="utf-8" if ctype != "image/svg+xml" else None)
            resp.headers["Content-Encoding"] = "gzip"
        else:
            resp = web.Response(body=raw, content_type=ctype)
        resp.headers["Vary"] = "Accept-Encoding"
    else:
        resp = await handler(req)
    p = req.path
    if p.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"
    elif p == "/" or p.endswith(".html") or p.endswith(".js"):
        resp.headers["Cache-Control"] = "no-cache"
    else:
        resp.headers["Cache-Control"] = "public, max-age=604800"
    resp.headers["X-Content-Type-Options"] = "nosniff"
    return resp

async def index(req):
    return web.FileResponse(os.path.join(SITE, "index.html"))

async def health(req):
    return web.Response(text="ok")

async def on_start(app):
    global http
    http = ClientSession(timeout=ClientTimeout(total=20))
    app["bg"] = [asyncio.create_task(bot_loop()), asyncio.create_task(nolead_loop()), asyncio.create_task(remind_loop())]

async def on_stop(app):
    for t in app.get("bg", []):
        t.cancel()
    if http:
        await http.close()

def make_app():
    init_db()
    app = web.Application(middlewares=[headers], client_max_size=12 * 1024 * 1024)
    app.router.add_post("/api/ev", api_ev)
    app.router.add_post("/api/lead", api_lead)
    app.router.add_post("/api/admin", api_admin)
    app.router.add_post("/api/ref", api_ref)
    app.router.add_post("/api/tool", api_tool)
    app.router.add_post("/api/carousel", api_carousel)
    app.router.add_get("/health", health)
    app.router.add_get("/", index)
    app.router.add_static("/", SITE, show_index=False, follow_symlinks=False)
    app.on_startup.append(on_start)
    app.on_cleanup.append(on_stop)
    return app

if __name__ == "__main__":
    if not ADMIN_IDS:
        log.warning("ADMIN_IDS пуст — админка никому не откроется")
    web.run_app(make_app(), host="0.0.0.0", port=int(os.environ.get("PORT", "8080")), access_log=None)
