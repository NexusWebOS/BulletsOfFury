"""Apply the Stages 6-9 audit fixes (C1, C2, C4) (SA1206) to their owning files.

    python tools/qa/stages_1206/apply_fixes_1206.py [--check]

Each edit is an exact, unique string replacement; the script refuses to write if any anchor
is missing or ambiguous, and keeps each file's line endings. --check only reports.
"""
import sys
from pathlib import Path

R = Path(__file__).resolve().parents[3]
EDITS = {
    # C2: s6r18Warm() was deleted in e77e61555 (hot atlas pages replaced the warm-up);
    # the dangling call threw in bossDie and skipped Decker's carrier-fall line.
    'assets/stage6_reactor_1018.js': [(
        "whvDeathStart(b);s6r18Warm();s6WingSay(",
        "whvDeathStart(b);s6WingSay(",
    )],
    # C1: Nyx is untargetable until a Retina lock reveals her and nothing said so;
    # without a scan the fight sat at her share of HP forever. Decker now calls it.
    'assets/nyx_retina_1029.js': [(
        " if(ny46Hidden(q)){for(const a of s6Wing?.ships||[])",
        " // SA1206: once Nyx is the only one left and still cloaked, tell the player to scan.\n"
        " if(q._ny46Hidden&&!b._rebels.ships.some(s=>s!==q&&!s.dead)){NY46.alone=(NY46.alone||0)+dt;\n"
        "  if(NY46.alone>=5){NY46.alone=-15;s6WingSay('DECKER','NYX IS CLOAKED! LOCK HER WITH YOUR RETINA SCAN TO BURN IT OFF!');Audio.SFX.retinaCharge?.();ny46Log('hint');}}\n"
        " else NY46.alone=0;\n"
        " if(ny46Hidden(q)){for(const a of s6Wing?.ships||[])",
    )],
    # C4: Furious Sumpjaw pair 14000 -> 9000 total (4500 each, 50/50 shares kept).
    # Audit: 412 s with Retina, still 7% after 1470 s without; Hard Dredger is 1579.
    'assets/sumpjaw_tandem_1105.js': [(
        "const hp=Math.round(a.maxhp*14000/2896)",
        "const hp=Math.round(a.maxhp*9000/2896)",
    )],
}

check = '--check' in sys.argv
ok, out = True, []
for rel, edits in EDITS.items():
    p = R / rel
    raw = p.read_bytes().decode('utf-8')
    crlf = '\r\n' in raw
    text = raw.replace('\r\n', '\n')
    for old, new in edits:
        n = text.count(old)
        done = text.count(new) == 1 and n == 0
        print(f'{rel}: anchor x{n}' + (' (already applied)' if done else ''))
        if done:
            continue
        if n != 1:
            ok = False
            continue
        text = text.replace(old, new)
    out.append((p, (text.replace('\n', '\r\n') if crlf else text).encode('utf-8')))
if ok and not check:
    for p, data in out:
        p.write_bytes(data)
print('OK' if ok else 'REFUSED: anchor mismatch, nothing written')
sys.exit(0 if ok else 1)
