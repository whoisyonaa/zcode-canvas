# Уведомления о сторонних компонентах

[English](NOTICE.md) · [Русский](NOTICE.ru.md)

> **Юридическая сила:** юридическую силу имеет английский оригинал — [NOTICE.md](NOTICE.md). Этот документ — его перевод на русский язык, приведённый для справки.

## zcode-fox-widget

Ресурсы настольного питомца в `pets/fox/` взяты без изменений из каталога `assets/` проекта
[zcode-fox-widget](https://github.com/pigeon189/zcode-fox-widget):

- `fox.png` — это `GLM.png` того проекта (лиса-горничная, добавленная pigeon189), переименованный.
- `Ya1.mp3`, `Ya2.mp3`, `D1.mp3` и `D2.mp3` перенесены в zcode-fox-widget из его вышестоящего проекта
  [DeepSeek-Balance-Whale-Widget](https://github.com/MeteorNOX/DeepSeek-Balance-Whale-Widget)
  от MeteorNOX через [zcode-whale-widget](https://github.com/nb10yyds/zcode-whale-widget) от nb10yyds.
  (Анимационный gif с поглаживанием по голове из того виджета не переносился.)

`src/runtime/pet.ts` заново реализует геометрию облачка речи, размеры шрифтов, анимацию нажатия,
привязку перетаскивания к четвертям и тайминги звука нажатия/отпускания из того виджета, а `src/runtime/pet-quotes.ts`
содержит подборку его набора реплик для лисы (`QUOTE_PACK_FOX`) с весами. Функции баланса, квот и биллинга не включены.

```
MIT License

Copyright (c) 2026 MeteorNOX
Copyright (c) 2026 pigeon189 (ZCode Fox Widget / zcode-fox-widget)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## zcode-eye-care

Палитра темы `eye-care` (`themes/eye-care/theme.json`, светлый режим) адаптирована из
`themes/light.css` проекта [zcode-eye-care](https://github.com/VoodooB0Ys/zcode-eye-care).

MIT License — Copyright (c) 2026 xhwx

## dsh-theme-endfield

Темы `endfield` и `endfield-wuling` адаптированы из
[dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield): палитра и её
правила контрастности (`docs/design-language.md`), решение с прямыми углами и вёрстка логотипа
на стартовой плашке. Контурные обои отрисовываются с помощью `scripts/build-endfield.mjs` на основе
его ядра рельефа, дословно перенесённого в `scripts/endfield/contour-kernel.js`.

MIT License — Copyright (c) 2026 ymh0000123

«Arknights: Endfield» и «ENDFIELD» принадлежат их соответствующим правообладателям; `endfield-wuling` — неофициальная фанатская работа, в ней нет официальных логотипов или художественных материалов. Тема `endfield` отличается: см. следующий раздел.

## dsh-theme-endfield-industries

Тема `endfield` («Endfield Industries · Valley Yellow») заменяет её прежнюю версию с контурными обоями
индустриальным обликом [dsh-theme-endfield-industries](https://github.com/Cyfarw9dd/dsh-theme-endfield-industries),
который сам происходит от dsh-theme-endfield: палитра и два дополнительных тёмных уровня, шкала
микроскруглений, а также заново реализованные текстуры, водяной знак, фирменный знак, материал кнопок и
анимация кнопок в виде полей `decor` Canvas. В `assets/endfield/` находятся художественные материалы плагина, из которых
`scripts/build-endfield.mjs` генерирует файлы темы; они не входят в npm-пакет.

Код и палитра темы распространяются по MIT — Copyright (c) 2026 ymh0000123, Copyright (c) 2026 Cyfarwydd.

**Художественные материалы не покрываются лицензией MIT этого проекта.** Эти файлы взяты с
официального сайта Arknights: Endfield (endfield.hypergryph.com) или обведены с его логотипов:

- `themes/endfield/texture-grid.svg` — официальная сетчатая текстура
- `themes/endfield/texture-wave.png`, `texture-wave-dark.png` (то же самое с инвертированной палитрой)
  и `texture-band.png` — официальные текстуры волны и ленточной волны
- `themes/endfield/button-texture.svg`, `button-texture-inverted.svg` — официальный материал кнопок
- `themes/endfield/emblem-en.svg`, `emblem-zh.svg`, `watermark-wordmark.svg`, `mark.svg` и
  `logo.svg` — векторные обводки логотипов и эмблем ENDFIELD / INDUSTRIES, а также фирменного знака
  на странице новой задачи

Arknights: Endfield, ENDFIELD и INDUSTRIES являются товарными знаками или объектами авторского права их
соответствующих правообладателей. Они включены только для некоммерческого фанатского использования; никакие права на них не
предоставляются, и они не могут повторно использоваться по лицензии MIT. Поэтому SPDX-выражение темы —
`MIT AND LicenseRef-Endfield-Artwork`. Всё остальное в теме оригинально и распространяется по MIT: палитра, шкала скруглений, штриховка и свечение (нарисованные градиентами CSS) и стартовая полоса прогресса.

Правообладатели, желающие удалить художественные материалы, могут открыть issue.

## NieR:Automata / YoRHa

Тема `yorha` — неофициальная фанатская работа, вдохновлённая NieR:Automata. Она не связана с
SQUARE ENIX CO., LTD. или PlatinumGames Inc., не одобрена и не спонсируется ими.

**Эмблема YoRHa не покрывается лицензией MIT этого проекта.** `themes/yorha/emblem.svg` —
векторная обводка эмблемы YoRHa из NieR:Automata, и та же эмблема встроена в
`themes/yorha/logo.svg`, `themes/yorha/wallpaper-dark.svg` и `themes/yorha/wallpaper-light.svg`.
NieR:Automata, YoRHa, эмблема YoRHa и слоган «For the Glory of Mankind» являются товарными знаками
или объектами авторского права SQUARE ENIX CO., LTD. Они включены только для некоммерческого фанатского использования;
никакие права на них не предоставляются, и они не могут повторно использоваться по лицензии MIT. Поэтому SPDX-выражение темы —
`MIT AND LicenseRef-YoRHa-Emblem`.

Всё остальное в теме оригинально и распространяется по MIT: палитра и компоновка, которые были измерены
по внутриигровым скриншотам и нарисованы по ним (ни один скриншот или игровой файл не включён); узоры обоев; и логотип YoRHa, перерисованный геометрическими штрихами, а не скопированный из шрифта или игрового файла.

Правообладатели, желающие удалить эмблему, могут открыть issue. Запуск
`node scripts/build-yorha.mjs --no-emblem` и удаление `themes/yorha/emblem.svg` убирают её
из всех файлов; остальная часть темы продолжает работать без изменений.

© SQUARE ENIX. NieR:Automata разработана PlatinumGames Inc.
