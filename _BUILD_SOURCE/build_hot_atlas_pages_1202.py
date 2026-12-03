"""Extract lossless pages for frequently used stage-entry and combat art."""

import json
import re
import sys
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets/game/shared/atlases/entry_combat_pages_1202'
VOLCANIC_BANKS = ('skimmer_attack', 'skimmer_roll', 'wasp_attack', 'thunder_attack',
                  'thunder_charge', 'thunder_roll', 'thruster', 'turret_laser',
                  'interceptor_heading', 'thunder_heading', 'wasp_heading', 'ash_roll')
STAGE6_AIRFRAMES = tuple(name + suffix for name in ('fighter_black', 'fighter_navy', 'fighter_teal', 'heavy_wind',
                                                    'bomber_navy', 'bomber_black') for suffix in ('', '_glow'))
ROSTER_SOURCES = (
    (2, 'v31', 'stage2_amplify_art_1031.js', 'banks', VOLCANIC_BANKS),
    (3, 'i31', 'stage3_amplify_art_1031.js', 'banks', ('muzzle', 'turret_laser', 'laser')),
    (6, 'ca111', 'carrier_assault_art_1101.js', 'banks', ('exhaust', 'exhaust_amber', 'nuclear_head')),
    (6, 'r46', 'enemy_flight_art_1031.js', 'models', ('bf_sky_stratus',)),
    (6, 's611', 'stage6_airframe_art_1101.js', 'banks', STAGE6_AIRFRAMES),
)


def frames(prefix, count):
    return [f'{prefix}{frame}' for frame in range(count)]


def save_page(page, dest):
    page.save(dest, lossless=True, exact=True, method=3)
    with Image.open(dest) as check:
        assert check.convert('RGBA').tobytes() == page.tobytes(), dest.name


def roster_pages(pages, only_keys=None):
    result = {}
    for stage, prefix, filename, section, names in ROSTER_SOURCES:
        text = (ROOT / 'assets' / filename).read_text(encoding='utf-8')
        art = json.JSONDecoder().raw_decode(text.split(f'{prefix.upper()}_ART=', 1)[1].lstrip())[0]
        banks = {bank['key']: bank for bank in art[section].values()}
        for name in names:
            key = f'{prefix}_{name}'
            if only_keys is not None and key not in only_keys:
                continue
            bank = banks[key]
            cell = bank['cell']
            width, height = (2048 // cell) * cell, (640 // cell) * cell
            with Image.open(ROOT / bank['path']) as im:
                source = im.convert('RGBA')
            assert not (source.width % cell or source.height % cell), key
            folder = DEST
            if prefix in ('ca111', 's611'):
                folder = (ROOT / bank['path']).parent
            elif prefix == 'r46':
                folder = ROOT / 'assets/game/levels/stage_06/enemies/flight_pages_1203'
                folder.mkdir(parents=True, exist_ok=True)
            keys = []
            for y in range(0, source.height, height):
                for x in range(0, source.width, width):
                    subpage = f'nca_entry_combat_s{stage}_{key}_{len(keys)}'
                    suffix = 'page_' if stage == 6 else ''
                    dest = folder / f'{key}_{suffix}{len(keys)}.webp'
                    save_page(source.crop((x, y, min(x + width, source.width), min(y + height, source.height))), dest)
                    pages[subpage] = dest.relative_to(ROOT).as_posix()
                    keys.append(subpage)
            result[key] = dict(cols=width // cell, rows=height // cell,
                               stride=(source.width + width - 1) // width, keys=keys)
    return result


def write_registry(pages, cells, rosters):
    registry = json.dumps(dict(pages=pages, cells=cells, rosters=rosters), separators=(',', ':'))
    (ROOT / 'assets/hot_atlas_pages_1202.js').write_text(
        '"use strict";\nconst BOF_HOT_ATLAS=' + registry + ';\n'
        'for(const [key,path] of Object.entries(BOF_HOT_ATLAS.pages))XART._src[key]=path;\n'
        'for(const [key,[original,cell]] of Object.entries(BOF_HOT_ATLAS.cells)){\n'
        '  const table=original.length>5?BOFX.playercells:BOFX.cells;\n'
        '  const entry=table[key];\n'
        '  if(entry?.length===original.length&&entry.every((value,i)=>value===original[i]))table[key]=cell;\n'
        '}\n',
        encoding='utf-8', newline='\n',
    )


def effect_pages(pages, cells, groups):
    data = (ROOT / 'assets/manifest.js').read_text(encoding='utf-8')
    sources = {}
    DEST.mkdir(parents=True, exist_ok=True)
    for group, keys in groups.items():
        key = f'entry_combat_{group}_1202'
        page = Image.new('RGBA', ({'special': 1152, 'fire_wave': 1280}.get(group, 1056), 1536))
        x = y = 2
        width = height = row = 0
        for name in keys:
            rect = re.search(r'"' + re.escape(name) + r'":(\["[^\]]+\])', data)
            path = re.search(r'"' + re.escape(name) + r'":"(assets/[^"]+)"', data)
            original = json.loads(rect[1])
            source_path = path[1]
            _, sx, sy, w, h, *trim = original
            if source_path not in sources:
                with Image.open(ROOT / source_path) as source:
                    sources[source_path] = source.convert('RGBA')
            if x + w + 2 > page.width:
                x = 2
                y += row + 4
                row = 0
            assert y + h + 2 <= page.height, (group, name)
            page.paste(sources[source_path].crop((sx, sy, sx + w, sy + h)), (x, y))
            cells[name] = [original, ['nca_' + key if trim else key, x, y, w, h, *trim]]
            width, height, row = max(width, x + w + 2), max(height, y + h + 2), max(row, h)
            x += w + 4
        assert keys, group
        page = page.crop((0, 0, (width + 1) // 2 * 2, (height + 1) // 2 * 2))
        dest = DEST / f'{group}.webp'
        save_page(page, dest)
        pages['nca_' + key] = dest.relative_to(ROOT).as_posix()


def main():
    radial = {'radial': frames('nxp_radial_', 8)}
    if any(flag in sys.argv for flag in ('--thunder-only', '--carrier-effects-only', '--stage6-airframes-only', '--warbomb-head-only')):
        text = (ROOT / 'assets/hot_atlas_pages_1202.js').read_text(encoding='utf-8')
        prior = json.JSONDecoder().raw_decode(text.split('BOF_HOT_ATLAS=', 1)[1])[0]
        pages, cells, rosters = prior['pages'], prior['cells'], prior['rosters']
        if '--thunder-only' in sys.argv:
            keys = {f'v31_{name}' for name in VOLCANIC_BANKS if name.startswith('thunder_')}
        elif '--stage6-airframes-only' in sys.argv:
            keys = {f's611_{name}' for name in STAGE6_AIRFRAMES}
        elif '--warbomb-head-only' in sys.argv:
            keys = {'ca111_nuclear_head'}
        else:
            keys = {'i31_laser', 'ca111_exhaust', 'ca111_exhaust_amber', 'ca111_nuclear_head', 'r46_bf_sky_stratus'}
            effect_pages(pages, cells, radial)
        for key in keys:
            for page in rosters.get(key, {}).get('keys', ()):
                pages.pop(page, None)
        rosters.update(roster_pages(pages, keys))
        write_registry(pages, cells, rosters)
        return
    data = (ROOT / 'assets/manifest.js').read_text(encoding='utf-8')
    groups = {
        'stage6_card': ['scard_6'],
        'warning': frames('retm_', 4) + frames('retmb_', 4) + ['nwarn_alert', 'nwarn_yield', 'nwarn_shoot'],
        'gun': sorted(set(re.findall(r'"(mgcf_\d+_\d+)":\[', data))),
        'impact': frames('nxp_white_', 8) + frames('nx_small_', 8) + frames('ngm_shock_', 8),
        'frost': frames('nsr_frost_', 8),
        'exhaust': frames('mexh_', 6),
        'smoke': frames('nsd_chim_', 8),
        'dissolve': frames('nsd_diss_', 8),
        'ring': frames('nsd_ring_', 8),
        'barrage': frames('nxp_barrage_', 8),
        'cluster': frames('nxp_clus_', 8),
        **radial,
        'upward': frames('nxp_upward_', 8),
        'fire_wave': frames('nwf_fire_', 8),
        'missile': frames('msl_2_', 6) + ['mslB_2_2'],
        'pickups': ['nba_boxpill', 'missilebox'] + [f'pwr_speed_{frame}' for frame in range(1, 6)],
        'rebel': frames('florb_', 8) + ['nsw_icon_cole', 'special_axel'],
        'special': [f'special_{name}' for name in ('falva', 'freezer', 'juggernaut', 'lizzie', 'maverick', 'yuri')],
    }
    pages = {}
    cells = {}
    effect_pages(pages, cells, groups)
    rosters = roster_pages(pages)
    write_registry(pages, cells, rosters)
    print(f'Verified {len(cells)} source cells and {len(rosters)} roster banks on {len(pages)} lossless pages.')


if __name__ == '__main__':
    main()
