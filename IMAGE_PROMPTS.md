# Промпты для ChatGPT: фото и картинки для сайта Larinum

> **Выполнено 19.12.2026.** Тимур сгенерировал фото по этим промптам, пять из них стоят на сайте (см. `CONTENT_STATUS.md`). Файл оставлен на случай, если захочется заменить кадры.

Сайт уже работает без этих картинок: на их местах стоят аккуратные заглушки. Когда картинки будут готовы, их нужно только положить в папку и вписать путь в один файл настроек.

## Как генерировать

1. Открой ChatGPT (модель с генерацией изображений).
2. Для фото 1 и 2 сначала загрузи 2 или 3 своих хороших фото: лицо при дневном свете, без очков и фильтров, анфас и вполоборота. Добавь фразу: «Use my face from these photos, keep my identity exactly».
3. Вставь промпт целиком, на английском: так результат точнее.
4. Если лицо получилось не похожим, напиши: «Keep my face exactly as in the reference photos, change nothing else».
5. Скачай результат в полном размере (PNG) и пришли мне в чат или положи в папку `Desktop\claude\фото-для-сайта`.

Палитра сайта: глубокий космос, индиго, фиолетовый, бирюзовый. Золота нет.

---

## 1. Главное фото: ты на первом экране (обязательно)

Файл: `hero-portrait.png`. Формат вертикальный 4:5 (например, 1024×1536), **прозрачный фон**. Фото встанет перед огромным словом LARINUM и планетой.

```
Use my face from the reference photos and keep my identity exactly.
A cinematic portrait of a young male entrepreneur, 18 years old, founder of tech startups.
He wears a perfectly tailored dark charcoal suit with a black shirt, no tie, top button open.
Framing: from the waist up, body turned slightly to the side, face toward the camera, calm and confident expression, arms relaxed or one hand in pocket.
Lighting: dramatic low-key studio light, soft cool key light on the face, a turquoise rim light (#5EF2E6) from the left edge and a violet rim light (#8B7BFF) from the right edge, deep shadows, high contrast, premium editorial look like a magazine cover for a tech founder.
Background: fully transparent, clean cutout of the person only, no floor, no shadow on the ground.
Style: photorealistic, 85mm lens, sharp focus on eyes, natural skin texture, no text, no logos, no watermark.
Vertical 4:5 composition, the person fills most of the frame, top of the head fully inside the frame.
```

Если прозрачный фон не получился, попроси: «Remove the background completely, transparent PNG».

---

## 2. Второе фото: раздел «Обо мне» (желательно)

Файл: `about-portrait.jpg`. Вертикальный 4:5, фон обычный.

```
Use my face from the reference photos and keep my identity exactly.
A cinematic photo of a young male entrepreneur, 18 years old, in a dark charcoal suit with a black shirt, no tie.
He sits at a minimal dark desk at night, working on a laptop, looking at the screen with focus. The laptop screen softly lights his face in cool blue.
Behind him a large window shows a night sky full of stars and a faint violet and turquoise nebula.
Color palette: deep space black, indigo, violet (#8B7BFF) and turquoise (#5EF2E6) accent light, no warm or golden tones.
Mood: calm, focused, premium, a founder building his product late at night.
Photorealistic, 50mm lens, shallow depth of field, natural skin texture, no text, no logos, no watermark.
Vertical 4:5 composition.
```

---

## 3. Сцена Prod: чёрный ИИ-робот (желательно)

Файл: `prod-robot.png`. Квадрат 1:1 или 4:5, **прозрачный или чисто чёрный фон**. Это стиль только Prod: обсидиан и фиолетовый неон, никакого мрамора.

```
A sleek humanoid AI robot head and shoulders, made of glossy black obsidian and dark graphite metal, elegant minimal design, smooth faceted surfaces, no exposed wires.
A thin horizontal glowing violet visor line (#8B7BFF) where the eyes would be.
Lighting: strong violet neon rim light (#8B7BFF) outlining the silhouette from behind and from the right, a subtle deep purple glow (#2A0E5C) in the shadows, very dark overall, high contrast, cinematic.
The robot looks slightly to the side, calm and intelligent, premium tech product aesthetic.
Background: pure black (#000000) or transparent, nothing else in the frame.
Photorealistic 3D render, studio quality, sharp details, no text, no logos, no watermark.
Square 1:1 composition, the head is centered with some empty space around it.
```

---

## 4. Сцена Uknow: мраморный мыслитель (по желанию)

Сейчас там стоит мраморный бюст из архива Uknow, перекрашенный в бирюзовый свет. Этот промпт нужен, только если захочешь свою, новую статую. Стиль только Uknow: мрамор и бирюза.

Файл: `youknow-statue.png`. Вертикальный 4:5, чисто чёрный фон.

```
An antique white marble statue bust of a male philosopher in the classical Greek style, calm noble face, curly hair, short beard, draped toga on the shoulders, looking slightly down and to the side in deep thought.
Lighting: dark museum atmosphere, a cool turquoise light (#5EF2E6) from the side creating a strong rim light on the face and curls, subtle thin glowing turquoise lines like circuit traces reflected on the marble, deep black shadows.
The marble has realistic veins and texture, no cracks on the face, the face looks natural and beautiful, not distorted.
Background: pure black (#000000), nothing else in the frame.
Photorealistic, studio product photography, sharp focus, no text, no logos, no watermark.
Vertical 4:5 composition, the bust is centered.
```

Проверь лицо статуи глазами: если оно странное или искажённое, сгенерируй ещё раз.

---

## Куда это вставить потом

Я сделаю это сам, когда ты пришлёшь файлы. Для справки:

1. Файлы кладутся в `public/images/`.
2. Пути вписываются в `src/config/site.ts`:
   - `identity.portrait.src = '/images/hero-portrait.png'`
   - `identity.aboutPhoto.src = '/images/about-portrait.jpg'`
   - `scenes.prod.src = '/images/prod-robot.png'`
   - `scenes.youknow.src = '/images/youknow-statue.png'`
3. Пустой путь означает заглушку. Ничего не ломается, если какой-то картинки пока нет.
