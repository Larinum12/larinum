# HANDOFF: точка продолжения

Читать первым при продолжении работы. Обновлено: 19.12.2026.

## Состояние

Тестовая версия сайта готова и проверена локально. 19.12 сделан редизайн «Чистый космос» (см. `DESIGN_DECISIONS.md`), вечером того же дня внесены правки Тимура: глубокий космос на видеокарте, Uknow вместо YouKnow, печать основателя в сцене Uknow, новые тексты. Чек-лист дизайна и три круга критиков: `DESIGN_CHECKLIST.md`, `QA_REPORT.md` (цикл 8).

- Три языка: `/`, `/uz/`, `/en/`.
- Первый экран, манифест, сцены Prod и Uknow, семь услуг, обо мне, процесс, FAQ, бриф в demo-режиме.
- Фото Тимура (19.12) стоят на сайте: первый экран, «Обо мне», сцены Prod и Uknow (статуя у Регистана и печать основателя).
- Подключены Telegram `@LarinumMm`, ссылка на лендинг Uknow и канал Uknow AI. Остальные контакты и соцсети пустые; кнопки появятся сами, когда значения впишут в `site.ts`.
- Production-сборка проходит, тесты зелёные (подробности в `QA_REPORT.md`).
- Локальный git-репозиторий на ветке `main`, ZIP с исходниками лежит в `release/`.

**Не сделано, нужен владелец:**

| Что | Статус | Почему |
|---|---|---|
| Репозиторий на GitHub | BLOCKED | Нет входа в GitHub (в браузере страница логина), нет `gh` CLI |
| Деплой на Netlify | BLOCKED | Нет входа в Netlify, нет `netlify` CLI |
| Остальные контакты, соцсети | По желанию Тимура | Telegram, Uknow и Uknow AI уже подключены |
| Приём заявок | Ждёт Тимура | Нужен адрес формы (например Formspree), до этого demo-режим |

## Публикация (выполнить после входа)

### 1. GitHub

Сначала один раз укажи своё имя и email для коммитов. Лучше noreply-адрес из GitHub → Settings → Emails.

```powershell
cd <папка проекта>\timur-ismailov-portfolio
git config user.name "Timur Ismailov"
git config user.email "<твой-noreply>@users.noreply.github.com"
git rebase --root --exec "git commit --amend --no-edit --reset-author"
```

Это перепишет автора локальных коммитов: сейчас там временный адрес `noreply@larinum.local`.

На github.com/new создай публичный репозиторий `timur-ismailov-portfolio` без README и без .gitignore, затем:

```powershell
git remote add origin https://github.com/<логин>/timur-ismailov-portfolio.git
git push -u origin main
```

### 2. Netlify

1. app.netlify.com → **Add new site → Import an existing project → GitHub** → выбрать `timur-ismailov-portfolio`.
2. Настройки берутся из `netlify.toml` (`npm run build`, папка `dist`, Node 24). Нажать **Deploy**.
3. После деплоя открыть адрес и проверить: `/`, `/uz/`, `/en/`, `/sitemap-index.xml`, `/robots.txt`.
4. По желанию: Site configuration → Change site name, например `larinum`.

Без GitHub: собрать `npm run build` и перетащить папку `dist` на app.netlify.com/drop (нужен вход).

## Как продолжить разработку

```powershell
cd <папка проекта>\timur-ismailov-portfolio
npm install
npm run dev          # http://localhost:4321
npm run verify       # check + unit + build + e2e
```

На рабочем компьютере Тимура Node портативный: перед командами в Git Bash добавь его папку в PATH (путь записан в локальных заметках, не в репозитории).

## Критерии готовности из ТЗ

| Критерий | Статус |
|---|---|
| Все основные разделы существуют | Выполнено |
| Тексты вычитаны, RU/UZ/EN работают | Выполнено (узбекский вычитан машинно и тестом букв; носителю стоит проверить живость формулировок) |
| Ссылки и формы ведут себя честно | Выполнено: пустые ссылки не выводятся, demo-режим ничего не отправляет |
| Портфолио и услуги оформлены | Выполнено |
| Портрет легко заменить | Выполнено (`identity.portrait.src`) |
| Контакты централизованы | Выполнено (`src/config/site.ts`) |
| Production build проходит | Выполнено |
| Ключевые сценарии протестированы | Выполнено (Playwright, 57 тестов) |
| Независимые QA-проходы | Выполнено (5 циклов, включая отдельного ревьюера) |
| ZIP создан | Выполнено (`release/`) |
| README, DESIGN_DECISIONS, QA_REPORT, HANDOFF | Выполнено |
| GitHub и Netlify | BLOCKED: нужен вход владельца |

## Первое следующее действие

Тимуру: войти в GitHub и Netlify (или дать Claude команду сделать это вместе). Затем выполнить раздел «Публикация» выше.
