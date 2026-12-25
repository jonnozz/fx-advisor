"""Backtest các chiến lược TradingLab code được, trên nến XAUUSDT của Binance.

Dùng:  python research/backtest.py <thư mục chứa 5m, 15m, 1h, 4h, 1d .json> <file kết quả .json> [binance|fx]
Nến:   [openTime, open, high, low, close, volume, quoteVolume, trades, takerBuyBase, takerBuyQuote]

Quy ước: tín hiệu tính trên nến đã đóng, vào ở giá mở nến sau (hoặc limit); nến chạm cả stop và target thì tính là thua;
mỗi chiến lược chỉ giữ một lệnh một lúc; phí binance: taker 0.05%, maker 0.02% mỗi chiều; phí fx: 0.005% mỗi chiều (spread khoảng 0.35 USD/oz). Số sau dấu # là số video trong playlist.
"""
import itertools, json, sys
import numpy as np
from numba import njit

TAKER, MAKER = (0.00005, 0.00005) if 'fx' in sys.argv[3:] else (0.0005, 0.0002)
SPLIT = 0.6          # 60% đầu để chọn cách ghép, 40% sau để kiểm chứng
RECENT = 12          # chiến lược khác "đồng thuận" nếu có tín hiệu cùng hướng trong 12 nến
MIN_IS, MIN_OOS = 40, 20

# ---------- chỉ báo ----------
@njit
def ema(x, n):
    o = np.empty_like(x); a = 2 / (n + 1); o[0] = x[0]
    for i in range(1, len(x)): o[i] = o[i-1] + a * (x[i] - o[i-1])
    return o
@njit
def rma(x, n):
    o = np.empty_like(x); o[0] = x[0]
    for i in range(1, len(x)): o[i] = o[i-1] + (x[i] - o[i-1]) / n
    return o
def sma(x, n):
    c = np.cumsum(np.insert(x, 0, 0.0)); o = np.full(len(x), np.nan); o[n-1:] = (c[n:] - c[:-n]) / n; return o
def roll(x, n, f):
    o = np.full(len(x), np.nan); o[n-1:] = f(np.lib.stride_tricks.sliding_window_view(x, n), axis=1); return o
def shift(x, k=1):
    o = np.full(len(x), np.nan); o[k:] = x[:-k]; return o
def rsi(c, n):
    d = np.diff(c, prepend=c[0]); a = rma(np.abs(d), n); return 50 + 50 * np.divide(rma(d, n), a, out=np.zeros_like(a), where=a > 0)
def atr(h, l, c, n):
    p = np.roll(c, 1); p[0] = c[0]; return rma(np.maximum(h - l, np.maximum(abs(h - p), abs(l - p))), n)
@njit
def supertrend(h, l, c, a, m):
    n = len(c); d = np.ones(n); line = np.empty(n); up = (h[0]+l[0])/2 - m*a[0]; dn = (h[0]+l[0])/2 + m*a[0]; line[0] = up
    for i in range(1, n):
        mid = (h[i]+l[i])/2; u = mid - m*a[i]; w = mid + m*a[i]
        if c[i-1] > up: u = max(u, up)
        if c[i-1] < dn: w = min(w, dn)
        d[i] = 1 if c[i] > dn else (-1 if c[i] < up else d[i-1]); up, dn = u, w
        line[i] = up if d[i] > 0 else dn
    return d, line
@njit
def last_swings(h, l, k):
    """Swing high/low gần nhất đã được xác nhận tại mỗi nến (cần k nến hai bên) và swing liền trước nó."""
    n = len(h); sh = np.full(n, np.nan); sl = np.full(n, np.nan); ph = np.full(n, np.nan); pl = np.full(n, np.nan)
    for i in range(n):
        if i: sh[i], sl[i], ph[i], pl[i] = sh[i-1], sl[i-1], ph[i-1], pl[i-1]
        j = i - k
        if j >= k:
            if h[j] == h[j-k:i+1].max(): ph[i] = sh[i]; sh[i] = h[j]
            if l[j] == l[j-k:i+1].min(): pl[i] = sl[i]; sl[i] = l[j]
    return sh, sl, ph, pl

# ---------- mô phỏng ----------
@njit
def simulate(h, l, o, c, idx, side, limit, stop, target, flip, wait, hold):
    """Trả về (nến vào, nến ra, R sau phí, R trước phí). limit=nan: vào giá mở nến kế. target=nan: thoát khi flip đổi dấu."""
    m, n = len(idx), len(c); ent = np.full(m, -1); ext = np.full(m, -1); net = np.full(m, np.nan); gross = np.full(m, np.nan)
    for q in range(m):
        s = side[q]; i = idx[q] + 1; price = np.nan; st = stop[q]; tp = target[q]
        if i >= n: continue
        if np.isnan(limit[q]): price = o[i]; fee = TAKER
        else:
            fee = MAKER
            for j in range(i, min(i + wait, n)):
                if s * (limit[q] - (l[j] if s > 0 else h[j])) >= 0: i = j; price = min(limit[q], o[j]) if s > 0 else max(limit[q], o[j]); break
                if not np.isnan(tp) and s * ((h[j] if s > 0 else l[j]) - tp) >= 0: break
            if np.isnan(price): continue
        risk = s * (price - st)
        if risk <= price * 0.0003: continue
        if not np.isnan(tp) and s * (tp - price) <= 0: continue
        for j in range(i, min(i + hold, n)):
            worst = l[j] if s > 0 else h[j]; best = h[j] if s > 0 else l[j]; out = np.nan; f2 = TAKER
            if s * (worst - st) <= 0: out = st if j == i or s * (o[j] - st) > 0 else o[j]
            elif not np.isnan(tp) and s * (best - tp) >= 0 and (j > i or np.isnan(limit[q])): out = tp; f2 = MAKER
            elif (np.isnan(tp) and flip[j] == -s) or j == min(i + hold, n) - 1: out = c[j]
            if not np.isnan(out):
                if j == n - 1 and s * (worst - st) > 0 and f2 == TAKER: break
                gross[q] = s * (out - price) / risk; net[q] = gross[q] - (fee * price + f2 * out) / risk; ent[q] = i; ext[q] = j; break
    return ent, ext, net, gross
@njit
def no_overlap(idx, ext, ok):
    keep = np.zeros(len(idx), np.bool_); busy = -1
    for q in range(len(idx)):
        if ok[q] and idx[q] >= busy: keep[q] = True; busy = ext[q]
    return keep

# ---------- mẫu hình SMC ----------
@njit
def sweep_setups(o, h, l, c, lo_lv, hi_lv, bos_h, bos_l, mode, span, look, min_rr, need_close_in):
    """Quét mức -> phá cấu trúc bằng thân nến -> vào. mode 0: FVG, 1: Fib 0.618, 2: inversion FVG (vào khi đóng cửa)."""
    out = []; n = len(c)
    for s in (1, -1):
        i = look
        while i < n - 2:
            lv = lo_lv[i] if s > 0 else hi_lv[i]; ext = l[i] if s > 0 else h[i]
            if np.isnan(lv) or s * (lv - ext) <= 0 or s * (lv - o[i]) > 0 or (need_close_in and s * (c[i] - lv) <= 0): i += 1; continue
            bos = bos_h[i] if s > 0 else bos_l[i]; tgt = h[i-look:i].max() if s > 0 else l[i-look:i].min(); done = i
            gap = np.nan
            if mode == 2:
                for t in range(i, i - 15, -1):
                    if s > 0 and h[t] < l[t-2]: gap = l[t-2]; break
                    if s < 0 and l[t] > h[t-2]: gap = h[t-2]; break
            for j in range(i + 1, min(i + span, n - 1)):
                ext = min(ext, l[j]) if s > 0 else max(ext, h[j]); done = j
                if mode == 2:
                    if not np.isnan(gap) and s * (c[j] - gap) > 0:
                        if s * (tgt - c[j]) >= min_rr * s * (c[j] - ext): out.append((j, s, np.nan, ext, tgt))
                        break
                    continue
                if np.isnan(bos) or s * (c[j] - bos) <= 0: continue
                if s * (bos - lv) <= 0: break
                top = h[i:j+1].max() if s > 0 else l[i:j+1].min(); en = np.nan
                if mode == 1: en = top - 0.618 * (top - ext); tgt = top
                else:
                    for t in range(j, i + 1, -1):
                        if s > 0 and l[t] > h[t-2]: en = l[t]; break
                        if s < 0 and h[t] < l[t-2]: en = h[t]; break
                    if s * (tgt - top) < 0: tgt = top
                if not np.isnan(en) and s * (en - ext) > 0 and s * (tgt - en) >= min_rr * s * (en - ext): out.append((j, s, en, ext, tgt))
                break
            i = done + 1
    return out
@njit
def zone_setups(o, h, l, c, a, sh, sl, ph, pl, mode):
    """mode 0: demand/supply có BOS, ở nửa discount, RR>=2.5 (#108, #98, #53). mode 1: FVG trong golden zone 0.618-0.79 (#122, #47)."""
    out = []; n = len(c)
    for i in range(30, n):
        for s in (1, -1):
            lvl = sh[i-1] if s > 0 else sl[i-1]; base = sl[i] if s > 0 else sh[i]
            if np.isnan(lvl) or np.isnan(base) or s * (c[i] - lvl) <= 0 or s * (c[i-1] - lvl) > 0: continue
            up = (sl[i] > pl[i]) if s > 0 else (sh[i] < ph[i])
            if not up: continue
            top = h[i] if s > 0 else l[i]; leg = s * (top - base)
            if leg < 2 * a[i]: continue
            if mode == 0:
                for t in range(i, i - 25, -1):
                    body = s * (c[t] - o[t])
                    if body > 1.2 * a[t] and s * (c[t-1] - o[t-1]) <= 0:
                        en = h[t-1] if s > 0 else l[t-1]; st = (l[t-1] if s > 0 else h[t-1]) - s * 0.1 * a[t]
                        if s * (en - base) <= 0.5 * leg and s * (top - en) >= 2.5 * s * (en - st) > 0: out.append((i, s, en, st, top))
                        break
            else:
                z1, z2 = top - s * 0.618 * leg, top - s * 0.79 * leg
                for t in range(i, i - 25, -1):
                    g = l[t] if s > 0 else h[t]; g0 = h[t-2] if s > 0 else l[t-2]
                    if s * (g - g0) > 0 and s * (g - z2) >= 0 and s * (z1 - g0) >= 0:
                        out.append((i, s, min(g, z1) if s > 0 else max(g, z1), z2 - s * 0.25 * a[i], top)); break
    return out
@njit
def abc_setups(h, l, c, r, k):
    """#36: A-B-C rồi phá B, RSI tại B > 50 và RSI tại C > RSI tại A."""
    out = []; n = len(c); piv = []
    for i in range(2*k, n):
        j = i - k
        if h[j] == h[j-k:i+1].max(): piv.append((j, 1))
        elif l[j] == l[j-k:i+1].min(): piv.append((j, -1))
        if len(piv) < 3: continue
        (A, x), (B, y), (C, z) = piv[-3], piv[-2], piv[-1]
        for s in (1, -1):
            if (x, y, z) != (-s, s, -s) or i - C > 30: continue
            pa, pb, pc = (l[A], h[B], l[C]) if s > 0 else (h[A], l[B], h[C])
            if s * (pc - pa) > 0 and s * (r[B] - 50) > 0 and s * (r[C] - r[A]) > 0 and s * (c[i] - pb) > 0 and s * (c[i-1] - pb) <= 0: out.append((i, s, np.nan, pc, 2.0))
    return out

# ---------- chiến lược ----------
def build(tf, d, daily, h4):
    T, o, h, l, c, v = d[:6]; T = T.astype(np.int64); n = len(c); nan = np.full(n, np.nan); A = atr(h, l, c, 14)
    e200, e50 = ema(c, 200), ema(c, 50); r14 = rsi(c, 14); S = {}; sh, sl, ph, pl = last_swings(h, l, 5)
    flip0 = np.zeros(n)
    def add(name, vids, up, dn, sl_long, sl_short, rr=None, flip=None):
        """rr: target theo bội số R; None nghĩa là thoát khi flip đổi dấu."""
        up, dn = [np.nan_to_num(np.asarray(x, float)).astype(bool) for x in (up, dn)]
        i = np.flatnonzero(up | dn); i = i[(i > 250) & (i < n - 1)]; s = np.where(up[i], 1, -1); st = np.where(s > 0, sl_long[i], sl_short[i])
        en = o[i+1]; ok = (s * (en - st) > 0); i, s, st, en = i[ok], s[ok], st[ok], en[ok]
        S[name] = (vids, i, s, np.full(len(i), np.nan), st, en + rr * (en - st) if rr else np.full(len(i), np.nan), flip if flip is not None else flip0)
    def add_setups(name, vids, rows, r_multiple=False):
        rows = sorted(x for x in rows if 250 < x[0] < n - 1); a = np.array(rows, float).reshape(-1, 5); i = a[:, 0].astype(int); tp = a[:, 4]
        if r_multiple: tp = o[i+1] + a[:, 4] * (o[i+1] - a[:, 3])
        S[name] = (vids, i, a[:, 1].astype(int), a[:, 2], a[:, 3], tp, flip0)
    cross = lambda a, b: (a > b) & (shift(a) <= shift(b))
    m = ema(c, 12) - ema(c, 26); sg = ema(m, 9)
    add('MACD+EMA200', [1], cross(m, sg) & (m < 0) & (c > e200), cross(sg, m) & (m > 0) & (c < e200), e200, e200, 1.5)
    mid = sma(c, 30); sd = roll(c, 30, np.std); r13 = rsi(c, 13); lo, hi = c < mid - 2*sd, c > mid + 2*sd; a1, b1 = lo & (r13 < 25), hi & (r13 > 75)
    fl = np.where(c > mid, -1, 1); add('BB30+RSI13 về giữa', [2], a1, b1, c - 2*A, c + 2*A, None, None)
    k = S['BB30+RSI13 về giữa']; S['BB30+RSI13 về giữa'] = (*k[:5], mid[k[1]], flip0)
    m20, m50, m100 = sma(c, 20), sma(c, 50), sma(c, 100)
    fd = (shift(l, 2) < np.fmin(np.fmin(l, shift(l)), np.fmin(shift(l, 3), shift(l, 4)))); fu = (shift(h, 2) > np.fmax(np.fmax(h, shift(h)), np.fmax(shift(h, 3), shift(h, 4))))
    pl2, ph2 = shift(l, 2), shift(h, 2)
    add('Fractal+3MA', [3], fd & (m20 > m50) & (m50 > m100) & (pl2 < m20) & (c > m100), fu & (m20 < m50) & (m50 < m100) & (ph2 > m20) & (c < m100),
        np.where(pl2 < m50, m100, m50), np.where(ph2 > m50, m100, m50), 1.5)
    po, pc = shift(o), shift(c); eb = (pc < po) & (c > po) & (o <= pc); es = (pc > po) & (c < po) & (o >= pc)
    add('EMA200+RSI50+Engulfing', [8], eb & (c > e200) & (r14 > 50), es & (c < e200) & (r14 < 50), c - 2*(h-l), c + 2*(h-l), 2)
    d12, L12 = supertrend(h, l, c, atr(h, l, c, 12), 3.0); d10, L10 = supertrend(h, l, c, atr(h, l, c, 10), 1.0); d11, L11 = supertrend(h, l, c, atr(h, l, c, 11), 2.0)
    e1 = e200; dema = 2*e1 - ema(e1, 200)
    x = np.where((d12 > 0) & (c > dema), 1, np.where((d12 < 0) & (c < dema), -1, 0)); xp = np.roll(x, 1)
    add('DEMA200+Supertrend', [9, 13], (x > 0) & (xp != 1), (x < 0) & (xp != -1), L12, L12, None, d12)
    x3 = np.where((d12+d10+d11) == 3, 1, np.where((d12+d10+d11) == -3, -1, 0)); xp = np.roll(x3, 1)
    add('3 Supertrend', [6], (x3 > 0) & (xp != 1), (x3 < 0) & (xp != -1), L12, L12, 1.5)
    hl = np.zeros(n); mh, ml = sma(h, 20), sma(l, 20); hl = np.where(c > mh, 1, np.where(c < ml, -1, 0)).astype(float)
    for i in range(1, n):
        if hl[i] == 0: hl[i] = hl[i-1]
    mf = np.divide((c-l)-(h-c), h-l, out=np.zeros(n), where=h > l) * v; cmf = sma(mf, 20) / np.maximum(sma(v, 20), 1e-9); xp = np.roll(hl, 1)
    add('SSL20+CMF+EMA200', [21], (hl > 0) & (xp < 0) & (cmf > 0) & (c > e200), (hl < 0) & (xp > 0) & (cmf < 0) & (c < e200), roll(l, 10, np.min), roll(h, 10, np.max), None, hl)
    add('Kênh MA20 high/low', [28], (c > mh) & cross(c, shift(sh)), (c < ml) & cross(shift(sl), c), ml, mh, 1.5)
    psh, psl = shift(sh), shift(sl); body = abs(c - o)
    add('Breakout nến mạnh', [7, 43], cross(c, psh) & (c - o > 1.2*A) & (c - psh > 0.5*body), cross(psl, c) & (o - c > 1.2*A) & (psl - c > 0.5*body), psh - 0.25*A, psl + 0.25*A, 1.5)
    dh, dl = roll(h, 96, np.max), roll(l, 96, np.min); dm = (dh+dl)/2; at25 = atr(h, l, c, 25); mom = np.nan_to_num(c - shift(c, 25)); lw = ema(np.nan_to_num(sma(mom, 25)) / at25, 20); vm = sma(v, 30)
    add('Donchian96+LWTI+Volume', [56, 57], (h >= dh) & (shift(h) < shift(dh)) & (lw > 0) & (v > vm) & (c > o), (l <= dl) & (shift(l) > shift(dl)) & (lw < 0) & (v > vm) & (c < o), dm, dm, 2)
    f = sma(c, 3) - sma(c, 10); f = np.nan_to_num(f); g = np.nan_to_num(sma(f, 16)); up = g > shift(g)
    peak = roll(f, 10, np.max) >= roll(f, 40, np.max); trough = roll(f, 10, np.min) <= roll(f, 40, np.min); df = f - g; pdf, p2 = shift(df), shift(df, 2)
    near = abs(pdf) < 0.15 * A
    add('Anti MACD 3/10/16', [70], up & peak & near & (df > pdf) & (pdf <= p2), ~up & trough & near & (df < pdf) & (pdf >= p2), roll(l, 10, np.min), roll(h, 10, np.max), 1.5)
    b = ema(c, 13); mt = np.where((b > ema(c, 21)) & (b > ema(c, 34)) & (b > ema(c, 55)), 1, np.where((b < ema(c, 21)) & (b < ema(c, 34)) & (b < ema(c, 55)), -1, 0))
    hh, ll = np.nan_to_num(roll(h, 10, np.max)), np.nan_to_num(roll(l, 10, np.min)); smi = 200 * ema(ema(c - (hh+ll)/2, 3), 3) / np.maximum(ema(ema(hh-ll, 3), 3), 1e-9); ss = ema(smi, 3)
    add('EMA Trend Meter+SMI', [86], (mt > 0) & cross(smi, ss) & (roll(smi, 5, np.min) < -40), (mt < 0) & cross(ss, smi) & (roll(smi, 5, np.max) > 40), roll(l, 10, np.min), roll(h, 10, np.max), 2)
    add('RSI hồi về 50 theo trend', [68], (c > e200) & (e50 > e200) & cross(r14, np.full(n, 50.)) & (roll(r14, 20, np.max) > 65), (c < e200) & (e50 < e200) & cross(np.full(n, 50.), r14) & (roll(r14, 20, np.min) < 35), roll(l, 10, np.min), roll(h, 10, np.max), 1.5)
    add('Liquidity grab (râu quét)', [48, 50, 51], (l < psl) & (c > psl) & (np.minimum(o, c) - l > 0.5*(h-l)), (h > psh) & (c < psh) & (h - np.maximum(o, c) > 0.5*(h-l)), l - 0.05*A, h + 0.05*A, 2)
    v20 = sma(v, 20)
    add_setups('ABC breakout+RSI', [36], abc_setups(h, l, c, r14, 5), True)
    # mức theo ngày (UTC, giống nến ngày Binance) và phiên New York
    day = T // 86400000; pdh, pdl, dop = nan.copy(), nan.copy(), nan.copy(); DT = daily[0].astype(np.int64) // 86400000; pos = np.searchsorted(DT, day); pos = np.minimum(pos, len(DT)-1)
    ok = pos >= 1; pdh[ok], pdl[ok] = daily[2][pos[ok]-1], daily[3][pos[ok]-1]; first = np.r_[True, day[1:] != day[:-1]]; dop = o[np.maximum.accumulate(np.where(first, np.arange(n), 0))]
    sw = lambda *a: sweep_setups(o, h, l, c, *a)
    add_setups('Sweep+BOS+FVG', [25, 34, 61, 75, 76, 83, 90, 94, 97, 126, 156], sw(sl, sh, sh, sl, 0, 30, 50, 1.0, False))
    add_setups('PDH/PDL+BOS+FVG', [99, 149], sw(pdl, pdh, sh, sl, 0, 48, 96, 2.5, False))
    add_setups('Sweep+Inversion FVG', [110, 114], sw(sl, sh, sh, sl, 2, 20, 50, 1.0, False))
    add_setups('Fakeout+Breakout+Fib', [152, 153], sw(sl, sh, sh, sl, 1, 30, 50, 1.0, True))
    add_setups('Supply/Demand discount', [53, 98, 108, 148], zone_setups(o, h, l, c, A, sh, sl, ph, pl, 0))
    add_setups('Golden zone+FVG', [47, 122, 147], zone_setups(o, h, l, c, A, sh, sl, ph, pl, 1))
    # ---------- bộ lọc: +1 cho phép long, -1 cho phép short, 0 không cho; hoặc 2 = cả hai ----------
    sgn = lambda x: np.nan_to_num(np.sign(x)); F = {}
    step = T[1] - T[0]; close_t = T + step
    def htf(D, x, dur):  # giá trị của nến khung lớn ĐÃ ĐÓNG tại lúc nến này đóng
        p = np.searchsorted(D[0].astype(np.int64) + dur, close_t, 'right') - 1; return np.where(p >= 0, x[np.maximum(p, 0)], 0)
    F['Trên/dưới EMA200 (#1,#8)'] = sgn(c - e200)
    F['Trend 4H: EMA50/200 (#18,#20)'] = htf(h4, sgn(ema(h4[4], 50) - ema(h4[4], 200)), 14400000)
    hm = ema(h4[4], 12) - ema(h4[4], 26); F['MACD 4H cùng hướng (#14)'] = htf(h4, sgn(hm - ema(hm, 9)), 14400000)
    D = daily; dc = D[4]; mo = sum(np.nan_to_num(np.sign(dc - shift(dc, q))) for q in (7, 14, 30, 60)); F['Momentum ngày AHL (#155)'] = htf(D, np.where(mo >= 2, 1, np.where(mo <= -2, -1, 0)), 86400000)
    pivot = (D[2]+D[3]+D[4])/3; F['Pivot P ngày (#32)'] = sgn(c - htf(D, pivot, 86400000))
    F['Mua dưới/bán trên giá mở ngày (#81,#87)'] = -sgn(c - dop)
    dh1, dl1 = shift(D[2]), shift(D[3]); bias = np.where((D[3] < dl1) & (dc > dl1), 1, 0) + np.where((D[2] > dh1) & (dc < dh1), -1, 0); bias = np.where(dc > dh1, 1, np.where(dc < dl1, -1, bias)); F['Bias nến ngày (#154)'] = htf(D, bias, 86400000)
    F['3 Supertrend đồng màu (#6,#23)'] = x3.astype(float)
    F['RSI đúng phía 50 (#8,#36)'] = sgn(r14 - 50)
    F['CMF đúng phía 0 (#21)'] = sgn(cmf)
    rh, rl = roll(h, 50, np.max), roll(l, 50, np.min); F['Nửa discount/premium (#79,#108)'] = -sgn(c - (rh+rl)/2)
    F['Volume > MA20 (#56,#140)'] = np.where(v > v20, 2, 0)
    hr = (T // 60000) % 1440; mon = (T.astype('datetime64[ms]').astype('datetime64[M]').astype(int) % 12) + 1; off = np.where((mon >= 4) & (mon <= 10), 240, 300); ny = (hr - off) % 1440
    F['Phiên New York 9:30-16:00 (#61,#100)'] = np.where((ny >= 570) & (ny < 960), 2, 0)
    return S, F, (T, o, h, l, c)

def stats(R, G, w=None):
    n = len(R)
    if n == 0: return dict(n=0)
    win = R > 0; loss = -R[~win].sum()
    return dict(n=n, wr=round(100*win.mean(), 1), exp=round(R.mean(), 3), gross=round(G.mean(), 3), pf=round(R[win].sum()/loss, 2) if loss > 0 else None, total=round(R.sum(), 1),
                t=round(R.mean()/(R.std(ddof=1)/np.sqrt(n)), 2) if n > 2 else None, dd=round((np.maximum.accumulate(np.r_[0, R.cumsum()]) - np.r_[0, R.cumsum()]).max(), 1))

def main(src, dst):
    load = lambda k: np.array(json.load(open(f'{src}/{k}.json')), float).T
    daily, h4 = load('1d'), load('4h'); rows = []; combos = []; tests = 0
    for tf in ('5m', '15m', '1h'):
        d = load(tf); S, F, (T, o, h, l, c) = build(tf, d, daily, h4); n = len(c); cut = int(n * SPLIT); hold = {'5m': 576, '15m': 384, '1h': 240}[tf]
        recent = {}
        for k, (vid, i, s, *_r) in S.items():
            up, dn = np.full(n, -10**9), np.full(n, -10**9); up[i[s > 0]] = i[s > 0]; dn[i[s < 0]] = i[s < 0]; ar = np.arange(n)
            recent[k] = ((ar - np.maximum.accumulate(up)) <= RECENT, (ar - np.maximum.accumulate(dn)) <= RECENT)
        for name, (vid, i, s, lim, st, tp, fl) in S.items():
            ent, ext, R, G = simulate(h, l, o, c, i, s, lim, st, tp, fl.astype(float), 48, hold); good = ~np.isnan(R)
            def run(mask):
                k = no_overlap(i, ext, good & mask); a, b = k & (i < cut), k & (i >= cut); return k, stats(R[a], G[a]), stats(R[b], G[b]), stats(R[k], G[k])
            _, a, b, al = run(np.ones(len(i), bool)); rows.append(dict(tf=tf, name=name, videos=vid, IS=a, OOS=b, all=al))
            cond = {f'lọc: {k}': (x[i] == 2) | (x[i] == s) for k, x in F.items()}
            cond |= {f'cùng: {k}': np.where(s > 0, u[i], w[i]) for k, (u, w) in recent.items() if k != name}
            singles = []
            for k, x in cond.items():
                _, a, b, al = run(x); tests += 1; combos.append(dict(tf=tf, base=name, parts=[k], IS=a, OOS=b, all=al))
                if a['n'] >= MIN_IS: singles.append((a['gross'], k))  # trước phí, để mọi mức phí thử cùng danh sách
            top = [k for _, k in sorted(singles, reverse=True)[:8]]
            for size in (2, 3):
                for ks in itertools.combinations(top, size):
                    _, a, b, al = run(np.logical_and.reduce([cond[k] for k in ks])); tests += 1; combos.append(dict(tf=tf, base=name, parts=list(ks), IS=a, OOS=b, all=al))
        print(tf, n, 'nến; cắt tại', str(T[cut].astype('datetime64[ms]'))[:10], flush=True)
    json.dump(dict(tests=tests, single=rows, combos=combos), open(dst, 'w'), ensure_ascii=False)

if __name__ == '__main__': main(*sys.argv[1:3])
