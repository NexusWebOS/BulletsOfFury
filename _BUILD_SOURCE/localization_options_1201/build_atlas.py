"""Bake the locale text into transparent, fixed-size bitmap strips for the game."""

import json
from base64 import b64decode
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


WORK = Path(__file__).resolve().parent
OUTPUT = WORK / 'generated'
HEIGHTS = [8, 10, 12, 14, 16, 18, 22]
PALETTES = ['#f1f5fb', '#afc8de', '#ffcf68', '#ff9a87']
FONTS = {
    'ja': 'Yu Gothic UI', 'ko': 'Malgun Gothic', 'zh-Hans': 'Microsoft YaHei UI',
    'zh-Hant': 'Microsoft JhengHei UI', 'th': 'Leelawadee UI', 'hi': 'Nirmala UI',
}


def read_locales():
    header, *blocks = (WORK / 'options.txt').read_text(encoding='utf-8').strip().split('\n\n')
    keys = header.replace('\n', '|').split('|')
    assert len(keys) == len(set(keys)) == 70
    packs = []
    for block in blocks:
        name, *rows = block.splitlines()
        locale, label, aliases = name.split('|')
        assert all(len(row.split('|')) == 10 for row in rows), locale
        strings = [text for row in rows for text in row.split('|')]
        assert len(strings) == len(keys) and all(strings), locale
        packs.append(dict(id=locale, label=label, aliases=aliases.split(','),
            direction='rtl' if locale in ('ar', 'he') else 'ltr', legacy=dict(zip(keys, strings))))
    assert len(packs) == len({p['id'] for p in packs}) == 28
    return packs


BAKE = r'''({items, heights, colors}) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const width = 2048;
  let x = 0, y = 0, rowHeight = 0;
  const index = Object.create(null), cells = [];
  function useFont(item, px) {
    ctx.font = `600 ${px}px "${item.font}", sans-serif`;
    ctx.direction = item.direction;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  for (const item of items) {
    const frames = index[item.text] = [];
    useFont(item, 32);
    const reference = ctx.measureText(item.text);
    const ink = reference.actualBoundingBoxAscent + reference.actualBoundingBoxDescent;
    if (ink < 1) throw Error(`Invalid bitmap text ${item.text}`);
    for (const height of heights) {
      const px = Math.max(6, Math.floor(32 * height / ink));
      useFont(item, px);
      const a = ctx.measureText(item.text);
      const left = Math.ceil(a.actualBoundingBoxLeft), right = Math.ceil(a.actualBoundingBoxRight);
      const ascent = Math.ceil(a.actualBoundingBoxAscent), descent = Math.ceil(a.actualBoundingBoxDescent);
      const w = 2 * Math.ceil((left + right + 4) / 2);
      const h = 2 * Math.ceil((ascent + descent + 4) / 2);
      const strip = w * colors.length;
      if (strip > width) throw Error(`Bitmap exceeds sheet width ${item.text}`);
      if (x + strip > width) { y += rowHeight; x = 0; rowHeight = 0; }
      frames.push([x, y, w, h]);
      cells.push({item, px, x, y, w, left, ascent});
      x += strip;
      rowHeight = Math.max(rowHeight, h);
    }
  }
  canvas.width = width;
  canvas.height = y + rowHeight;
  for (const c of cells) {
    useFont(c.item, c.px);
    for (const [i, color] of colors.entries()) {
      ctx.fillStyle = color;
      ctx.fillText(c.item.text, c.x + c.w * i + c.left + 2, c.y + c.ascent + 2);
    }
  }
  return {index, png:canvas.toDataURL('image/png').split(',')[1], height:canvas.height};
}'''


def bake(page, name, items, heights):
    result = page.evaluate(BAKE, dict(items=items, heights=heights, colors=PALETTES))
    assert result['height'] <= 4096, (name, result['height'])
    image = Image.open(BytesIO(b64decode(result['png'])))
    image.save(OUTPUT / f'{name}.webp', lossless=True, method=4)
    return result['index']


def bitmap_item(text, pack):
    return dict(text=text, font=FONTS.get(pack['id'], 'Segoe UI'), direction=pack['direction'])


def main():
    packs = read_locales()
    OUTPUT.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='msedge', headless=True)
        page = browser.new_page()
        for pack in packs:
            items = [bitmap_item(text, pack) for text in dict.fromkeys(pack['legacy'].values())]
            pack['sprites'] = bake(page, pack['id'], items, HEIGHTS)
            print(pack['id'], len(items), flush=True)
        labels = bake(page, 'labels', [bitmap_item(pack['label'], pack) for pack in packs], HEIGHTS)
        browser.close()
    with (OUTPUT / 'locale_options_1201.js').open('w', encoding='utf-8', newline='\n') as f:
        f.write("'use strict';\n// Offline-rendered localized menu and gameplay text.\n")
        for name, data in [('BOF_OPTION_HEIGHTS', HEIGHTS), ('BOF_OPTION_LABELS', labels), ('BOF_OPTION_LOCALES', packs)]:
            f.write('const ' + name + '=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
