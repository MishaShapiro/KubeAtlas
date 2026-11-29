# Деплой на GitHub Pages

Сайт статический: сборка Vite в `dist/`. Деплоит GitHub Actions (`.github/workflows/deploy.yml`)
при каждом push в `main`. Перед публикацией workflow проверяет типы и целостность контента.

## 1. Создать репозиторий и запушить код

```bash
git init -b main
git add .
git commit -m "KubeAtlas: initial"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Папка `_source/` (экспорт переписки), `node_modules/` и `dist/` в репозиторий не попадут — они в `.gitignore`.

## 2. Включить Pages

1. В репозитории откройте **Settings → Pages**.
2. В **Build and deployment → Source** выберите **GitHub Actions**.

## 3. Дождаться деплоя

- Откройте вкладку **Actions** → workflow **Deploy to GitHub Pages**.
- Если push был до шага 2, нажмите **Run workflow** (или запушьте любой коммит).
- Когда оба job (`build`, `deploy`) станут зелёными, сайт появится по адресу:

```
https://<user>.github.io/<repo>/
```

## Дальнейшие обновления

```bash
npm run check   # типы + контент
git commit -am "Новая тема: ..."
git push        # через 1–2 минуты изменения будут на сайте
```

## Почему это работает без доп. настроек

- `base: './'` в `vite.config.ts` — пути к ресурсам относительные, поэтому сайт работает
  в подпапке `/<repo>/` при любом имени репозитория.
- Роутинг через hash (`#/topic/pod`) — прямые ссылки и обновление страницы не дают 404,
  отдельный `404.html` не нужен.

## Если что-то не так

| Проблема | Решение |
|---|---|
| Job `deploy` падает с ошибкой про environment / Pages | Проверьте, что в Settings → Pages выбран источник **GitHub Actions** |
| Job `build` падает на `npm run check` | Ошибка типов или битая ссылка в контенте — локально выполните `npm run check` |
| Белая страница | Откройте DevTools → Console; убедитесь, что открываете адрес со слешем в конце: `/<repo>/` |
| Изменения не видны | Подождите завершения workflow и обновите страницу без кэша (Ctrl+Shift+R) |
