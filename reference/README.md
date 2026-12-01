# Lietuvių kalba ukrainiečiams (A1–A2) — офлайн-архив

Личная офлайн-копия курса VDU: **https://openstudies.vdu.lt/course/view.php?id=216**

Архив содержит все 10 уроков, дополнительные интерактивные задания, PDF-словари и плеер,
который запускает оригинальные H5P-пакеты без Moodle и без интернета.

---

## Как открыть

В папке есть всё нужное, но H5P-плееру нужен локальный веб-сервер (иначе браузер
не даёт читать `content.json`).

**Способ 1 — двойной клик**

Откройте `start.command` (macOS). Он поднимет сервер и откроет браузер.

**Способ 2 — терминал**

```bash
cd ~/Documents/my/lt-kursas
python3 -m http.server 8000
# затем откройте http://localhost:8000
```

**Способ 3 — на телефоне/планшете (в одной Wi-Fi сети)**

```bash
cd ~/Documents/my/lt-kursas
python3 -m http.server 8000 --bind 0.0.0.0
# откройте http://<IP-компьютера>:8000 на телефоне
```

Прогресс просмотра и выбор языка (RU/UK/LT) хранятся в localStorage браузера.

---

## Что внутри

| Файл / папка | Что это |
|---|---|
| `index.html` | меню курса: 10 уроков, доп. задания, словари, прогресс |
| `viewer.html` | плеер одного H5P-задания (`?p=<slug>`) |
| `player/` | H5P Standalone 3.8.2 (офлайн-плеер) |
| `raw/` | оригинальные `.h5p` и `.pdf`, 1:1 с Moodle |
| `extracted/` | те же пакеты, распакованные (их читает плеер) |
| `pages/` | вводная страница и обзор итогового теста (HTML-снимок) |
| `quiz/` | офлайн-тренажёр итогового теста: `index.html` + `data.json` (60 вопросов) |
| `manifest.json` | список файлов с размерами и `sha256` + карта курса |
| `scripts/` | скрипты скачивания/сборки манифеста (для повторного бэкапа) |

### Уроки

| # | Урок | Книга | Доп. задания | Словарь |
|---|---|---|---|---|
| 1 | Malonu susipažinti! | 22.3 MB | — | `zodynas-01.pdf` |
| 2 | Mano šeima | 18.0 MB | кроссворд | `zodynas-02.pdf` |
| 3 | Skanaus! | 20.7 MB | флеш-карточки, кроссворд | `zodynas-03.pdf` |
| 4 | Kur susitinkame? | 29.7 MB | — | `zodynas-04.pdf` |
| 5 | Koks jaukus butas! | 25.6 MB | «найди слова» | `zodynas-05.pdf` |
| 6 | Puikiai atrodai! | 22.0 MB | «найди слова» | `zodynas-06.pdf` |
| 7 | Gydytojau! | 25.9 MB | — | `zodynas-07.pdf` |
| 8 | Gal galite padėti? | 26.0 MB | — | `zodynas-08.pdf` |
| 9 | Mano diena | 34.6 MB | — | `zodynas-09.pdf` |
| 10 | Mano laisvalaikis | 42.6 MB | — | `zodynas-10.pdf` |

Итого: **15 H5P-пакетов** (10 книг + 5 заданий) и **13 PDF**.

### Типы заданий в пакетах

`H5P.InteractiveBook`, `H5P.Column`, `H5P.DragQuestion` (перетаскивание картинок/подписей в зоны),
`H5P.DragText` (перетаскивание слов в пропуски), `H5P.ImageHotspots` (клики по картинке),
`H5P.Blanks`, `H5P.SingleChoiceSet`, `H5P.MarkTheWords`, `H5P.Crossword`, `H5P.Flashcards`,
`H5P.FindTheWords`, `H5P.Audio`, `H5P.Image`, `H5P.Table`, `H5P.AdvancedText`.

---

## Итоговый тест (тренажёр)

`quiz/` — полноценный офлайн-тренажёр: **60 вопросов** с вариантами, правильными ответами и
пояснениями из Moodle (собрано через web-service API, проверено повторной попыткой на 60/60).

Режимы: тренировка (сразу показывает ответ), экзамен (оценка в конце), повтор только ошибок.
Перемешивание вопросов/вариантов, статистика и прогресс — в `localStorage`. Интерфейс RU/UK/LT.

> В вашем профиле Moodle остались учебные попытки (2 шт.), включая проверочную на 60/60 —
> тест «Savikontrolės» с неограниченным числом попыток, на итоговую оценку это не влияет.

## Что не вошло

- **Форум «Skelbimai»** — объявлений там нет (0 обсуждений).
- Оценки/прогресс из журнала Moodle — не экспортируются.
- **Форум «Skelbimai»** — объявления, не учебный контент.
- Прогресс/оценки из Moodle не переносятся: плеер ведёт свой прогресс локально.

---

## Права

Материалы принадлежат **Университету Витовта Великого (VDU)** и авторам курса
(L. Kamandulytė-Merfeldienė, T. Ringailienė, J. Kazlauskas; иллюстрации — L. Valantiejienė).
В пакетах лицензия указана как «U» (не задана).

Это **личная копия для повторения материала**. Публиковать, выкладывать в открытый доступ
или распространять архив нельзя. Если нужен официальный доступ/копия — напишите авторам:
`laura.kamandulyte-merfeldiene@vdu.lt`.

---

## Как обновить архив

```bash
# 1. получить web-service token (нужен логин/пароль от openstudies.vdu.lt)
curl -s -X POST https://openstudies.vdu.lt/login/token.php \
  --data-urlencode "username=ВАШ_EMAIL" \
  --data-urlencode "password=ВАШ_ПАРОЛЬ" \
  --data-urlencode "service=moodle_mobile_app"

# 2. скачать пакеты
node scripts/download.js <TOKEN>

# 3. распаковать
for f in raw/*.h5p; do b=$(basename "$f" .h5p); mkdir -p "extracted/$b"; unzip -oq "$f" -d "extracted/$b"; done

# 4. пересобрать манифест
node scripts/manifest.js
```

Токен можно отозвать в профиле Moodle (Preferences → Security keys), он не влияет на пароль.

Скачано: 2026-12-01.
