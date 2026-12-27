# Draws the stained glass of the throne room. Usage: python glass.py <folder>
import sys, cv2, numpy as np
out = sys.argv[1]; rng = np.random.default_rng(11)
def smooth(h, w, sy, sx):
    n = cv2.GaussianBlur(rng.standard_normal((h, w)).astype('f4'), (0, 0), sigmaX=sx, sigmaY=sy); return (n - n.min()) / (n.max() - n.min())
def ramp(v, stops):
    p = [s[0] for s in stops]; return np.stack([np.interp(v, p, [s[1][k] for s in stops]) for k in range(3)], -1)
def window(name, w, h, cols, rows, stops, amber, bend):
    y, x = np.mgrid[0:h, 0:w].astype('f4'); v = y / h; u = x / w
    # leaded lines that sway like stems
    uu = u + bend * np.sin(v * 9 + 2.2 * np.sin(v * 4)) * np.sin(np.pi * u) + bend * .5 * np.sin(v * 23) * np.sin(2 * np.pi * u)
    edge = np.sort(np.r_[0, np.linspace(0, 1, cols + 1)[1:-1] + rng.uniform(-.05, .05, cols - 1), 1]); col = np.clip(np.searchsorted(edge, uu) - 1, 0, cols - 1)
    d = np.min(np.abs(uu[..., None] - edge) * w, -1); tint = np.zeros((h, w), 'f4'); warm = np.zeros((h, w), 'f4')
    for c in range(cols):
        cut = np.sort(np.r_[0, np.cumsum(rng.uniform(.45, 1.7, rows))]); cut = cut / cut[-1]
        vv = v + .012 * np.sin(u * 14 + c * 2) + (u - .5) * .05 * (-1) ** c; m = col == c
        k = np.clip(np.searchsorted(cut, vv) - 1, 0, rows - 1); t = rng.uniform(.35, 1.3, rows).astype('f4'); a = (rng.random(rows) < amber).astype('f4')
        tint[m] = t[k][m]; warm[m] = a[k][m]; dd = np.min(np.abs(vv[..., None] - cut) * h, -1); d[m] = np.minimum(d, dd)[m]
    g = ramp(v, stops); g = g * (1 - warm[..., None]) + np.array([1, .42, .10]) * warm[..., None] * .9
    streak = .3 + 1.15 * smooth(h, w, 60, 5) * smooth(h, w, 9, 9) * 2; seeds = 1 + .12 * (smooth(h, w, 1.2, 1.2) - .5)
    lead = np.clip((d - 4.2) / 2.5, 0, 1); rim = np.clip(d / 34, .45, 1)
    g = g * (tint * streak * seeds * rim)[..., None] * lead[..., None]
    cv2.imwrite(f'{out}/{name}.png', (np.clip(g, 0, 1)[..., ::-1] ** (1 / 2.2) * 255).astype('u1')); cv2.imwrite(f'{out}/{name}-lead.png', (lead * 255).astype('u1'))
night = [(0, (1, .74, .36)), (.28, (.95, .80, .42)), (.5, (.42, .62, .30)), (.72, (.05, .36, .20)), (1, (.008, .12, .07))]
strip = [(0, (1, .55, .2)), (.45, (1, .36, .12)), (.62, (.5, .6, .4)), (1, (.05, .5, .38))]
window('glass-tall', 640, 2880, 4, 15, night, .05, .10); window('glass-side', 640, 2400, 4, 12, night, .08, .13); window('glass-strip', 220, 2640, 3, 40, strip, .18, .03)
