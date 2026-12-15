#!/usr/bin/env bash
# Установка Okeanite рядом с Карми. Карми не меняется, кроме одного блока в Caddyfile.
set -euo pipefail
DIR=/opt/okeanite
REPO=https://github.com/okeantraffic-netizen/okeanite
HOST=okeanite.karmi.live
say(){ printf '\n\033[1m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[31mСТОП: %s\033[0m\nНичего в Карми не менялось.\n' "$*"; exit 1; }

command -v git >/dev/null || apt-get install -y -qq git >/dev/null
say "Память и диск"
free -h | head -2; df -h / | tail -1

say "Ищу Caddy Карми"
CADDY=$(docker ps --format '{{.Names}} {{.Image}}' | awk 'tolower($2) ~ /caddy/ {print $1; exit}')
[ -n "$CADDY" ] || die "не нашла контейнер Caddy"
NET=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$CADDY" | awk '{print $1}')
[ -n "$NET" ] || die "не нашла сеть Caddy"
CF=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}' "$CADDY")
if [ -z "$CF" ]; then
  D=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/etc/caddy"}}{{.Source}}{{end}}{{end}}' "$CADDY")
  [ -n "$D" ] && CF="$D/Caddyfile"
fi
[ -n "$CF" ] && [ -f "$CF" ] || die "не нашла Caddyfile"
echo "Caddy: $CADDY · сеть: $NET · Caddyfile: $CF"

say "Скачиваю Okeanite в $DIR"
if [ -d "$DIR/.git" ]; then git -C "$DIR" pull -q --ff-only; else git clone -q --depth 1 "$REPO" "$DIR"; fi
chmod -R a+rX "$DIR/site"
mkdir -p "$DIR/data"

cd "$DIR"
if [ ! -f .env ]; then
  say "Настройки бота (вводишь только ты, на экран токен не выводится)"
  read -r -s -p "Токен бота Okeanite: " TOKEN </dev/tty; echo
  read -r -p "Твой Telegram ID (цифры из @userinfobot): " AID </dev/tty
  case "$TOKEN" in *:*) ;; *) die "токен выглядит неверно";; esac
  case "$AID" in ''|*[!0-9,]*) die "ID должен быть из цифр";; esac
  umask 077
  printf 'BOT_TOKEN=%s\nADMIN_IDS=%s\nAPP_URL=https://%s\nCADDY_NET=%s\n' "$TOKEN" "$AID" "$HOST" "$NET" > .env
  unset TOKEN
else
  grep -q '^CADDY_NET=.' .env || sed -i "s/^CADDY_NET=.*/CADDY_NET=$NET/" .env
  echo ".env уже есть — оставляю"
fi

say "Запускаю контейнер okeanite"
if docker compose version >/dev/null 2>&1; then DC="docker compose"; else DC="docker-compose"; fi
$DC up -d --build
sleep 4
docker exec okeanite python -c "import urllib.request;print(urllib.request.urlopen('http://127.0.0.1:8080/health').read().decode())" \
  || die "контейнер не отвечает: docker logs okeanite"

say "Добавляю $HOST в Caddy"
if grep -q "^$HOST" "$CF"; then
  echo "блок уже есть"
else
  cp "$CF" "$CF.bak-okeanite"
  printf '\n%s {\n\treverse_proxy okeanite:8080\n}\n' "$HOST" >> "$CF"
  if ! docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
    cat "$CF.bak-okeanite" > "$CF"
    die "Caddyfile не прошёл проверку — вернула как было"
  fi
fi
docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || docker restart "$CADDY" >/dev/null

say "Проверка"
ok=""
for i in $(seq 1 12); do
  if curl -fsS --max-time 5 "https://$HOST/health" >/dev/null 2>&1; then ok=1; break; fi
  sleep 5
done
curl -fsS --max-time 5 https://karmi.live >/dev/null 2>&1 && echo "Карми: работает ✓" || echo "Карми: проверь karmi.live"
if [ -n "$ok" ]; then
  echo "Okeanite: https://$HOST работает ✓"
  echo "Открой своего бота Okeanite в Telegram и нажми /start"
else
  echo "Сайт ещё получает сертификат. Подожди минуту и открой https://$HOST"
fi
