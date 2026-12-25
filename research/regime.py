"""Chọn chiến lược theo kiểu thị trường, kiểm tra kiểu đi tới từng tháng (walk-forward).

Dùng: python research/regime.py <thư mục nến> <file kết quả .json> [binance|fx]

Kiểu thị trường lấy từ nến 4H đã đóng: ADX14 >= 20 là có trend (hướng theo EMA50/200), dưới 20 là đi ngang.
Đầu mỗi tháng chỉ nhìn các lệnh ĐÃ ĐÓNG trước đó để quyết định chiến lược nào được chạy trong từng kiểu thị trường.
"""
import json, sys
import numpy as np
from backtest import atr, build, ema, no_overlap, rma, simulate, stats, RECENT

HOLD = {'5m': 576, '15m': 384, '1h': 240}
F = lambda s: f'lọc: {s}'
SYSTEMS = {  # 5 bộ kết hợp trong 03-ket-hop.md
    'Bộ 1': ('1h', 'Kênh MA20 high/low', ['Trend 4H', 'Trên/dưới EMA200', 'CMF'], []),
    'Bộ 2': ('15m', 'ABC breakout+RSI', ['Trend 4H', 'Trên/dưới EMA200', '3 Supertrend'], []),
    'Bộ 3': ('1h', 'EMA200+RSI50+Engulfing', ['Pivot P', 'Volume'], ['3 Supertrend']),
    'Bộ 4': ('15m', 'EMA200+RSI50+Engulfing', ['Volume', 'Trend 4H'], ['Donchian96+LWTI+Volume']),
    'Bộ 5': ('5m', '3 Supertrend', ['Trend 4H', 'MACD 4H', 'Pivot P'], []),
}

def adx(h, l, c, n=14):
    up, dn = np.diff(h, prepend=h[0]), -np.diff(l, prepend=l[0]); a = atr(h, l, c, n)
    p = 100 * rma(np.where((up > dn) & (up > 0), up, 0.0), n) / a; m = 100 * rma(np.where((dn > up) & (dn > 0), dn, 0.0), n) / a
    return rma(100 * np.abs(p - m) / np.maximum(p + m, 1e-9), n)

def trades(src):
    """Mọi lệnh của mọi chiến lược: thời điểm tín hiệu, thời điểm đóng, chiều, R, kiểu thị trường lúc vào."""
    load = lambda k: np.array(json.load(open(f'{src}/{k}.json')), float).T
    daily, h4 = load('1d'), load('4h'); T4 = h4[0].astype(np.int64) + 14400000
    A = adx(h4[2], h4[3], h4[4]); reg = np.where(A < 20, 0, np.sign(ema(h4[4], 50) - ema(h4[4], 200))).astype(int); out = {}; share = {}
    for tf in ('5m', '15m', '1h'):
        S, Fl, (T, o, h, l, c) = build(tf, load(tf), daily, h4); step = T[1] - T[0]; n = len(c); ar = np.arange(n)
        R4 = reg[np.maximum(np.searchsorted(T4, T + step, 'right') - 1, 0)]; share = {int(k): round(float((R4 == k).mean()), 3) for k in (-1, 0, 1)}
        def near(name, i, s):
            _, j, q, *_r = S[name]; res = np.zeros(len(i), bool)
            for d in (1, -1):
                m = np.full(n, -10**9); m[j[q == d]] = j[q == d]; ok = ar - np.maximum.accumulate(m) <= RECENT; res |= (s == d) & ok[i]
            return res
        jobs = {(f'{k} {tf}'): (k, None) for k in S} | {k: (b, (f, g)) for k, (t, b, f, g) in SYSTEMS.items() if t == tf}
        for key, (base, extra) in jobs.items():
            _, i, s, lim, st, tp, fl = S[base]; ent, ext, R, G = simulate(h, l, o, c, i, s, lim, st, tp, fl.astype(float), 48, HOLD[tf]); ok = ~np.isnan(R)
            if extra:
                for f in extra[0]: x = next(v for k, v in Fl.items() if k.startswith(f)); ok &= (x[i] == 2) | (x[i] == s)
                for g in extra[1]: ok &= near(g, i, s)
            k = no_overlap(i, ext, ok); r = R4[i[k]]
            tag = np.where(r == 0, 'đi ngang', np.where(r == s[k], 'trend, đánh thuận', 'trend, đánh ngược'))
            out[key] = dict(t=T[i[k]] + step, end=T[ext[k]] + step, s=s[k], R=R[k], G=G[k], tag=tag)
    return out, share

def main(src, dst):
    tr, share = trades(src); TAGS = ['trend, đánh thuận', 'trend, đánh ngược', 'đi ngang']; res = dict(share=share, by_tag={}, forward={}, months=[], picks=[])
    for k, x in tr.items(): res['by_tag'][k] = {'tất cả': stats(x['R'], x['G'])} | {g: stats(x['R'][x['tag'] == g], x['G'][x['tag'] == g]) for g in TAGS}
    month = lambda t: np.datetime64(int(t), 'ms').astype('datetime64[M]')
    t_end = max(x['t'].max() for x in tr.values()); starts = np.arange(np.datetime64('2026-04'), month(t_end) + 1); names = [k for k in tr if not k.startswith('Bộ')]
    pools = {'Không chọn: chạy mọi chiến lược': [], 'Chỉ đánh thuận trend, mọi chiến lược': [], 'Chọn theo quá khứ, không xét thị trường': [], 'Chọn theo quá khứ + kiểu thị trường': []}
    for m in starts:
        a, b = (int(np.datetime64(q, 'ms').astype(np.int64)) for q in (m, m + 1)); picks = {}
        for k in names:
            x = tr[k]; now = (x['t'] >= a) & (x['t'] < b); past = x['end'] < a
            good = lambda q: q.sum() >= 30 and x['R'][q].mean() > 0 and x['R'][q].mean() / (x['R'][q].std(ddof=1) / np.sqrt(q.sum())) > 1
            pools['Không chọn: chạy mọi chiến lược'].append((x, now)); pools['Chỉ đánh thuận trend, mọi chiến lược'].append((x, now & (x['tag'] == TAGS[0])))
            if good(past): pools['Chọn theo quá khứ, không xét thị trường'].append((x, now))
            for g in TAGS:
                if good(past & (x['tag'] == g)): pools['Chọn theo quá khứ + kiểu thị trường'].append((x, now & (x['tag'] == g))); picks.setdefault(g, []).append(k)
        res['picks'].append(dict(month=str(m), picks=picks))
    for k, v in pools.items():
        cat = lambda f: np.concatenate([x[f][q] for x, q in v]) if v else np.array([]); R, G, t = cat('R'), cat('G'), cat('t'); o = np.argsort(t); res['forward'][k] = stats(R[o], G[o])
        res['forward'][k]['months'] = [round(float(R[(t >= int(np.datetime64(m, 'ms').astype(np.int64))) & (t < int(np.datetime64(m + 1, 'ms').astype(np.int64)))].mean()), 3) if ((t >= int(np.datetime64(m, 'ms').astype(np.int64))) & (t < int(np.datetime64(m + 1, 'ms').astype(np.int64)))).any() else None for m in starts]
    json.dump(res, open(dst, 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main(*sys.argv[1:3])
