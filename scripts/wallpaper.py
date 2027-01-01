"""Draws Hisar's wallpapers: a fortress above the strait, at blue hour and at dawn.

    python scripts/wallpaper.py        # rewrites public/hisar-{night,dawn,locked}.svg

Everything is generated from the numbers below, with a fixed seed, so a change
here is reviewable and the two scenes can never drift apart in shape.
"""

import math
import random
from pathlib import Path

W, H, SHORE = 3200, 2000, 1570

NIGHT = dict(
    sky=[(0, "#071024"), (.3, "#0d2149"), (.56, "#1a4183"), (.76, "#386bb9"), (.9, "#7ba4e0"), (1, "#a9c4ee")],
    moon="#f4f8ff", halo="#9dc0ff", halo_o=.5, stars=90,
    ridges=["#4a78c2", "#2f5ba6", "#1d4184"], hill=("#142f63", "#0a1a3c"),
    stone=("#17305f", "#2a4f92", "#7ea6ea"), stone_top="#98bbf5", dark="#0b1d42",
    wood="#0c1f47", wood2="#102a5a", light="#ffdc9c", light_o=1,
    water=[(0, "#5b8ad2"), (.12, "#2a569f"), (.5, "#102a5a"), (1, "#071024")], glint="#dbe8ff", glint_o=.5,
)
DAWN = dict(
    sky=[(0, "#9fc3ee"), (.35, "#c9dcf4"), (.62, "#f1e3e0"), (.82, "#fbd9c0"), (1, "#fde9d3")],
    moon="#fff6e6", halo="#ffe2bd", halo_o=.85, stars=0,
    ridges=["#c3cfe6", "#a5b9da", "#86a1cb"], hill=("#6f8fbf", "#4f70a6"),
    stone=("#8ba6cf", "#b3c6e3", "#fff1de"), stone_top="#fff6e9", dark="#5c7bae",
    wood="#4b6ba2", wood2="#5c7db3", light="#fff3d6", light_o=.9,
    water=[(0, "#f6dccb"), (.14, "#c5d3ea"), (.55, "#8fb0dc"), (1, "#6f97cd")], glint="#ffffff", glint_o=.6,
)

# The share page's closed state: the night scene with every window out.
LOCKED = {**NIGHT, "light": NIGHT["dark"], "light_o": .9, "locked": True}

HILL = [(-50, 1520), (420, 1500), (820, 1470), (1180, 1385), (1560, 1235), (1880, 1095),
        (2160, 1035), (2460, 1075), (2760, 1150), (3020, 1120), (3260, 1060)]
MOON = (2395, 690, 205)
TOWERS = [(1130, 1500, 190, 360), (2130, 1090, 236, 500), (2835, 1180, 196, 370)]  # cx, base, width, height


def ground(x):
    for (x0, y0), (x1, y1) in zip(HILL, HILL[1:]):
        if x0 <= x <= x1:
            t = (1 - math.cos(math.pi * (x - x0) / (x1 - x0))) / 2
            t = .5 * t + .5 * (x - x0) / (x1 - x0)
            return y0 + (y1 - y0) * t
    return HILL[-1][1]


def n(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def stops(items):
    return "".join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in items)


def ridge(rng, base, amp, step=40):
    a, b, c = (rng.uniform(0, 6.28) for _ in range(3))
    pts = []
    for x in range(-40, W + 80, step):
        y = base - amp * (.55 * math.sin(x / 520 + a) + .3 * math.sin(x / 230 + b) + .12 * math.sin(x / 71 + c))
        pts.append(f"{x} {n(y)}")
    return f"M-40 {SHORE}L" + "L".join(pts) + f"L{W + 40} {SHORE}Z"


def merlons(x0, x1, y, w, gap, h):
    """A row of battlements that always begins and ends on a merlon."""
    count = max(2, round((x1 - x0 + gap) / (w + gap)))
    pitch = (x1 - x0 - w) / (count - 1)
    return "".join(f"M{n(x0 + i * pitch)} {n(y)}v{-h}h{w}v{h}z" for i in range(count))


def tower(cx, base, w, h):
    top, half = base - h, w / 2
    ring = half + 15
    out = [f'<path fill="url(#stone)" d="M{n(cx - half - 9)} {base + 70}L{n(cx - half)} {top}H{n(cx + half)}L{n(cx + half + 9)} {base + 70}Z"/>']
    # A walkway ring carried on small corbels, then the battlements.
    for i in range(9):
        x = cx - ring + 7 + i * (2 * ring - 24) / 8
        out.append(f'<path fill="url(#dark)" d="M{n(x)} {top + 2}h10v17l-5 9l-5-9z"/>')
    out.append(f'<path fill="url(#stone)" d="M{n(cx - ring)} {top - 40}h{n(2 * ring)}v44h{n(-2 * ring)}z{merlons(cx - ring, cx + ring, top - 39, 25, 17, 30)}"/>')
    out.append(f'<path class="e" d="M{n(cx - ring)} {top - 39}h{n(2 * ring)}"/>')
    # A smaller drum on top, as the real towers carry.
    d = half * .56
    out.append(f'<path fill="url(#stone)" d="M{n(cx - d)} {top - 40}v-66h{n(2 * d)}v66z{merlons(cx - d, cx + d, top - 105, 19, 13, 20)}"/>')
    # Courses of stone, barely there.
    for y in range(int(top) + 60, int(base) + 40, 46):
        out.append(f'<path class="c" d="M{n(cx - half)} {y}q{n(half)} 9 {n(w)} 0"/>')
    for fx, fy in ((-.34, .26), (.08, .2), (-.08, .5), (.36, .44), (-.38, .72), (.14, .78)):
        out.append(slit(cx + fx * w, top + fy * h, 9, 27))
    out.append(slit(cx - 4, top - 84, 8, 20))
    return "".join(out)


def slit(x, y, w, h):
    return (f'<path class="w" d="M{n(x)} {n(y + h)}v{n(-h + w / 2)}a{n(w / 2)} {n(w / 2)} 0 0 1 {w} 0v{n(h - w / 2)}z"/>')


def wall(x0, x1, rise, step):
    """A curtain wall that climbs the hill in level steps."""
    out, x = [], x0
    while x < x1:
        e = min(x + step, x1)
        y = min(ground(x), ground(e)) - rise
        out.append(f'<path fill="url(#wall)" d="M{n(x)} {n(y)}H{n(e + 1)}V{n(max(ground(x), ground(e)) + 46)}H{n(x)}Z{merlons(x + 3, e - 3, y + 1, 15, 11, 17)}"/>')
        out.append(f'<path class="e" d="M{n(x)} {n(y)}H{n(e)}"/>')
        x = e
    return "".join(out)


def turret(x, h=150, w=74):
    y = ground(x) - h
    return (f'<path fill="url(#stone)" d="M{n(x - w / 2)} {n(y)}h{w}v{h + 50}h{-w}z{merlons(x - w / 2 - 6, x + w / 2 + 6, y + 1, 15, 10, 18)}'
            f'M{n(x - w / 2 - 6)} {n(y)}h{w + 12}v15h{-w - 12}z"/>' + slit(x - 4, y + 46, 8, 22))


def trees(rng, count, low, high):
    """A wooded slope: umbrella pines on trunks, with cypresses between them."""
    out = []
    spots = [(x, ground(x) + rng.uniform(low, high)) for x in (rng.uniform(-20, W + 20) for _ in range(count))]
    for cx, base, w, _ in TOWERS[1:]:
        spots += [(cx + rng.uniform(-.75, .75) * w, base + rng.uniform(72, 104)) for _ in range(count // 14)]
    for x, y in sorted(spots, key=lambda q: q[1]):
        y = min(y, SHORE + 4)
        # Keep the water gate and the shore tower in the open.
        if 1575 < x < 1880 and y > SHORE - 150 or 1020 < x < 1240:
            continue
        s = rng.uniform(.62, 1.15)
        if rng.random() < .34:
            w, h = 14 * s, 100 * s
            out.append(f"M{n(x)} {n(y - h)}q{n(w)} {n(h * .55)} {n(w * .6)} {n(h)}h{n(-1.2 * w)}q{n(-w * .4)} {n(-h * .45)} {n(w * .6)} {n(-h)}z")
        else:
            r = 36 * s
            out.append(f"M{n(x - r * 1.3)} {n(y - r * .55)}a{n(r * .66)} {n(r * .5)} 0 0 1 {n(r * .5)} {n(-r * .62)}a{n(r * .8)} {n(r * .62)} 0 0 1 {n(r * 1.5)} 0"
                       f"a{n(r * .66)} {n(r * .5)} 0 0 1 {n(r * .6)} {n(r * .62)}q{n(-r * 1.3)} {n(r * .34)} {n(-r * 2.6)} 0z"
                       f"M{n(x - 3)} {n(y - r * .6)}h6v{n(r * .75)}h-6z")
    return "".join(out)


def scene(p):
    rng = random.Random(1452)  # the year the fortress was built
    mx, my, mr = MOON
    far = [ridge(rng, 1352, 78), ridge(rng, 1432, 66), ridge(rng, 1502, 44)]
    hill = f"M-50 {SHORE + 6}L" + "L".join(f"{x} {n(ground(x))}" for x in range(-50, W + 60, 30)) + f"L{W + 50} {SHORE + 6}Z"
    fort = (wall(1130, 2130, 92, 92) + "".join(turret(x) for x in (1420, 1790)) + wall(2130, 2835, 92, 88)
            + turret(2490) + wall(2835, W + 20, 84, 90) + "".join(tower(*t) for t in TOWERS))
    # The water gate: one warm arch on the shore.
    gate = (f'<path fill="url(#wall)" d="M1600 {SHORE + 4}v-104h250v104z{merlons(1603, 1847, SHORE - 99, 16, 11, 17)}"/>'
            f'<path class="e" d="M1600 {SHORE - 100}h250"/><path class="w" d="M1702 {SHORE + 2}v-44a23 23 0 0 1 46 0v44z"/>')
    glints = []
    for _ in range(95):
        d = rng.random() ** 1.5
        y, spread = SHORE + 10 + d * 380, 34 + d * 240
        x, w = rng.gauss(mx, spread * .5), rng.uniform(18, 62) * (1 + d)
        glints.append(f'<path d="M{n(x - w)} {n(y)}q{n(w)} {n(-1.5 - 3 * d)} {n(2 * w)} 0q{n(-w)} {n(1.5 + 3 * d)} {n(-2 * w)} 0z" opacity="{round((1 - d * .75) * rng.uniform(.4, 1), 2)}"/>')
    ripples = "".join(f"M{n(rng.uniform(-100, W))} {n(SHORE + 14 + (rng.random() ** 1.3) * 400)}h{n(rng.uniform(60, 420))}" for _ in range(70))
    warm = "".join(f'<path d="M{n(1725 + rng.uniform(-16, 16) - w)} {n(SHORE + 9 + i * 13)}h{n(2 * w)}" opacity="{round(.75 - i * .07, 2)}"/>'
                   for i, w in enumerate((26, 20, 24, 15, 19, 11, 14, 8, 9)))
    stars = "".join(f'<circle cx="{n(rng.uniform(0, W))}" cy="{n(rng.random() ** 1.4 * 900)}" r="{n(rng.uniform(.9, 2.3))}" opacity="{round(rng.uniform(.25, .85), 2)}"/>'
                    for _ in range(p["stars"]))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">
<defs>
<linearGradient id="sky" x2="0" y2="1">{stops(p["sky"])}</linearGradient>
<linearGradient id="water" x2="0" y2="1">{stops(p["water"])}</linearGradient>
<linearGradient id="hill" x2="0" y2="1">{stops([(0, p["hill"][0]), (1, p["hill"][1])])}</linearGradient>
<linearGradient id="stone">{stops([(0, p["stone"][0]), (.55, p["stone"][0]), (.86, p["stone"][1]), (1, p["stone"][2])])}</linearGradient>
<linearGradient id="wall" x2="0" y2="1">{stops([(0, p["stone"][1]), (1, p["stone"][0])])}</linearGradient>
<linearGradient id="dark" x2="0" y2="1">{stops([(0, p["dark"]), (1, p["stone"][0])])}</linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="{p["halo"]}" stop-opacity="{p["halo_o"]}"/><stop offset=".35" stop-color="{p["halo"]}" stop-opacity="{p["halo_o"] * .42:.2f}"/><stop offset="1" stop-color="{p["halo"]}" stop-opacity="0"/></radialGradient>
<linearGradient id="mist" x2="0" y2="1"><stop offset="0" stop-color="{p["sky"][-1][1]}" stop-opacity="0"/><stop offset="1" stop-color="{p["sky"][-1][1]}" stop-opacity=".34"/></linearGradient>
<style>.e{{fill:none;stroke:{p["stone_top"]};stroke-width:2.5;opacity:.55}}.c{{fill:none;stroke:{p["dark"]};stroke-width:2;opacity:.28}}.w{{fill:{p["light"]};opacity:{p["light_o"]}}}</style>
</defs>
<rect width="{W}" height="{SHORE + 10}" fill="url(#sky)"/>
<g fill="#fff">{stars}</g>
<circle cx="{mx}" cy="{my}" r="980" fill="url(#halo)"/><circle cx="{mx}" cy="{my}" r="{mr}" fill="{p["moon"]}"/>
{"".join(f'<path fill="{c}" d="{d}"/>' for c, d in zip(p["ridges"], far))}
<rect y="1330" width="{W}" height="240" fill="url(#mist)"/>
<g id="land"><path fill="url(#hill)" d="{hill}"/>{fort}<path fill="{p["wood2"]}" d="{trees(rng, 230, 62, 330)}"/><path fill="{p["wood"]}" d="{trees(rng, 170, 210, 560)}"/>{gate}</g>
<rect y="{SHORE}" width="{W}" height="{H - SHORE}" fill="url(#water)"/>
<use href="#land" transform="translate(0 {n(SHORE * 1.42)}) scale(1 -.42)" opacity=".3"/>
<path d="{ripples}" fill="none" stroke="{p["glint"]}" stroke-width="2" opacity=".13"/>
<g fill="{p["glint"]}" opacity="{p["glint_o"]}">{"".join(glints)}</g>
<g fill="none" stroke="{p["light"]}" stroke-width="5" stroke-linecap="round" opacity="{p["light_o"]}">{"" if p.get("locked") else warm}</g>
</svg>'''


if __name__ == "__main__":
    out = Path(__file__).resolve().parent.parent / "public"
    for name, palette in (("hisar-night", NIGHT), ("hisar-dawn", DAWN), ("hisar-locked", LOCKED)):
        target = out / f"{name}.svg"
        target.write_text(scene(palette), encoding="utf-8", newline="\n")
        print(target.name, f"{target.stat().st_size / 1024:.0f} KB")
