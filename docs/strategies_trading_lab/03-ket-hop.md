# Kết hợp chiến lược

Dữ liệu: nến XAUUSDT Binance Futures từ 11/12/2025 đến 25/12/2026, khung 5m, 15m và 1h. 21 chiến lược code được, 5,909 cách ghép đã thử.

## Kết luận chính

1. **Không chiến lược đơn lẻ nào đáng tin khi đứng một mình trên vàng.** Trước phí, gần như tất cả quanh mức hòa vốn. Các con số như 86% hay 78% trong video không lặp lại được.
2. **Ghép tốt nhất là "thuận trend khung lớn + một tín hiệu vào lệnh".** Hai bộ lọc nâng tỉ lệ thắng đều nhất: trend 4H (EMA50/200) và pivot P ngày.
3. **Mức tăng của từng bộ lọc nhỏ, thường 1-3 điểm %.** Ghép đúng 2-3 lớp mới lên khoảng 6-15 điểm %, đổi lại số lệnh giảm nhiều.
4. **Phí quyết định lời lỗ.** Với phí taker Binance, hầu hết cách ghép ở 5m và 15m thua lỗ.

## Các bộ kết hợp giữ được kết quả ở cả hai giai đoạn

Giai đoạn 1 (tới 25/07/2026) dùng để tìm, giai đoạn 2 (từ 26/07/2026) để kiểm chứng. R là số tiền rủi ro mỗi lệnh: +0,30 nghĩa là trung bình mỗi lệnh lời 0,3 lần số tiền rủi ro.

| Bộ | Video | Khung | Tỉ lệ thắng gốc → ghép | Số lệnh | Tỉ lệ thắng GĐ1 / GĐ2 | R mỗi lệnh, phí sàn FX | R mỗi lệnh, phí Binance |
|---|---|---|---|---|---|---|---|
| 1 | #28 + #18/#20 + #1 + #21 | 1h | 46.4% → **57.7%** | 97 | 57.8% / 57.6% | +0.43 / +0.42 | +0.29 / +0.31 |
| 2 | #36 + #18/#20 + #1 + #6 | 15m | 37.4% → **51.2%** | 80 | 50.0% / 53.6% | +0.44 / +0.57 | +0.23 / +0.29 |
| 3 | #8 + #32 + #56/#140 + #6 | 1h | 37.9% → **48.6%** | 74 | 46.3% / 51.5% | +0.29 / +0.50 | +0.22 / +0.41 |
| 4 | #8 + #56 + #140 + #18/#20 | 15m | 37.6% → **52.6%** | 114 | 59.4% / 44.0% | +0.68 / +0.30 | +0.51 / +0.12 |
| 5 | #6 + #18/#20 + #14 + #32 | 5m | 41.2% → **47.5%** | 547 | 46.3% / 49.2% | +0.11 / +0.17 | -0.21 / -0.22 |

**Cảnh báo:** 5 bộ này được chọn sau khi đã nhìn cả hai giai đoạn, giữa hàng nghìn cách ghép, nên con số chắc chắn đẹp hơn thực tế. Xem đây là danh sách ứng viên để chạy demo, không phải bằng chứng có lời.

### Từng bộ trên từng khung

Cả 5 bộ chạy trên cả 3 khung, từ 11/12/2025 đến 25/12/2026. Dòng in đậm là khung app đang dùng. Thắng/thua tính sau phí sàn FX.

| Bộ | Khung | Số lệnh | Thắng | Thua | Tỉ lệ thắng | R mỗi lệnh, phí sàn FX | R mỗi lệnh, phí Binance |
|---|---|---|---|---|---|---|---|
| 1 | 5m | 966 | 403 | 563 | 41.7% | -0.02 | -0.49 |
| 1 | 15m | 367 | 160 | 207 | 43.6% | +0.06 | -0.22 |
| **1** | **1h** | **97** | **56** | **41** | **57.7%** | **+0.43** | **+0.30** |
| 2 | 5m | 200 | 72 | 128 | 36.0% | +0.02 | -0.32 |
| **2** | **15m** | **80** | **41** | **39** | **51.3%** | **+0.49** | **+0.25** |
| 2 | 1h | 17 | 8 | 9 | 47.1% | +0.40 | +0.30 |
| 3 | 5m | 709 | 256 | 453 | 36.1% | -0.00 | -0.44 |
| 3 | 15m | 267 | 115 | 152 | 43.1% | +0.22 | -0.01 |
| **3** | **1h** | **74** | **36** | **38** | **48.6%** | **+0.38** | **+0.30** |
| 4 | 5m | 276 | 121 | 155 | 43.8% | +0.23 | -0.12 |
| **4** | **15m** | **114** | **60** | **54** | **52.6%** | **+0.51** | **+0.34** |
| 4 | 1h | 32 | 11 | 21 | 34.4% | +0.02 | -0.04 |
| **5** | **5m** | **547** | **260** | **287** | **47.5%** | **+0.14** | **-0.22** |
| 5 | 15m | 221 | 103 | 118 | 46.6% | +0.13 | -0.08 |
| 5 | 1h | 85 | 42 | 43 | 49.4% | +0.21 | +0.10 |

- **Khung được in đậm là khung chọn sau khi đã thấy kết quả.** Bộ 1 và 4 tụt mạnh khi đổi khung, nên con số in đậm có phần do may.
- **Không bộ nào có lời với phí Binance ở khung 5m.**
- **Bộ 2 và 4 ở khung 1h chỉ có 17 và 32 lệnh**, quá ít để tin tỉ lệ thắng.
- **Chưa test vào lệnh ở 1m, 3m, 30m, 2h, 4H, 1D.** 4H và 1D chỉ dùng làm bộ lọc.

### Luật từng bộ (long; short làm ngược lại)

**Bộ 1, 1h.** Giá nằm trên kênh MA20 high/low và nến đóng cửa vượt swing high gần nhất. Lọc: EMA50 trên EMA200 ở 4H, giá trên EMA200 ở 1h, Chaikin Money Flow 20 trên 0. Stop ở MA20 của giá low, target 1,5R.

**Bộ 2, 15m.** Đáy A, đỉnh B, đáy C cao hơn A; RSI tại B trên 50 và RSI tại C cao hơn tại A; vào khi đóng cửa vượt B. Lọc: EMA50 trên EMA200 ở 4H, giá trên EMA200 ở 15m, cả 3 Supertrend (12/3, 10/1, 11/2) cùng xanh. Stop dưới C, target 2R.

**Bộ 3, 1h.** Nến bullish engulfing, giá trên EMA200, RSI14 trên 50. Lọc: giá trên pivot P ngày, volume trên MA20, bộ 3 Supertrend vừa chuyển xanh trong 12 nến. Stop bằng 2 lần chiều dài nến, target 2R.

**Bộ 4, 15m.** Tín hiệu engulfing như bộ 3. Lọc: trong 12 nến gần nhất có tín hiệu phá Donchian 96 kèm LWTI và volume, volume trên MA20, trend 4H tăng. Stop và target như bộ 3.

**Bộ 5, 5m.** 3 Supertrend cùng chuyển xanh. Lọc: trend 4H tăng, MACD 4H trên signal, giá trên pivot P ngày. Stop ở đường Supertrend 12/3, target 1,5R. Nhiều lệnh nhất nhưng chỉ có lời khi phí rất thấp.

### Luật SL/TP app đang dùng

Điểm vào giữ nguyên. Với bộ 1–4, SL lùi thêm 1 ATR14 của khung vào lệnh so với stop gốc ở trên, còn TP giữ theo stop gốc: 3 lần khoảng cách đó ở bộ 1 và 2, 2 lần ở bộ 3 và 4. Vì SL rộng hơn nên SL:TP thật thấp hơn 1:3 và 1:2. Bộ 5 không đổi. **Các bảng khác trong tài liệu này dùng luật gốc.**

Gộp mọi cách dời giờ bắt đầu nến, phí Binance, chưa bỏ lệnh ngược trend. Nhiều lệnh trùng cùng một cú chạy giá. Khoảng 95% tính bằng bootstrap theo tuần.

| Bộ | SL:TP thật, trung bình | Số lệnh | Tỉ lệ thắng cũ → mới | R mỗi lệnh cũ → mới | Khoảng 95% của R mới | R mới GĐ1 / GĐ2 |
|---|---|---|---|---|---|---|
| 1 | 1:2,1 | 865 | 51.8% → 46.1% | +0.10 → +0.27 | -0.02 đến +0.58 | +0.32 / +0.20 |
| 2 | 1:2,2 | 213 | 48.5% → 46.5% | +0.17 → +0.28 | -0.04 đến +0.59 | +0.22 / +0.39 |
| 3 | 1:1,6 | 823 | 46.8% → 54.3% | +0.24 → +0.27 | +0.09 đến +0.45 | +0.28 / +0.26 |
| 4 | 1:1,5 | 320 | 47.3% → 55.0% | +0.18 → +0.20 | +0.04 đến +0.36 | +0.35 / +0.03 |

Mức 1 ATR và tỉ lệ TP được chọn trên chính dữ liệu này, nên kết quả vẫn lạc quan.

### Định nghĩa chính xác

Mọi điều kiện tính trên nến **đã đóng**, vào lệnh ở giá mở nến kế tiếp.

- **Swing high/low:** nến có đỉnh cao nhất (đáy thấp nhất) so với 5 nến mỗi bên, nên chỉ được xác nhận sau 5 nến. "Vượt swing" là nến này đóng cửa qua mức đó còn nến trước thì chưa.
- **A, B, C (bộ 2):** ba swing liên tiếp. RSI14 lấy tại chính nến swing. Điểm phá B phải nằm trong 30 nến kể từ C.
- **Engulfing (bộ 3, 4):** thân nến bao trùm thân nến trước và ngược màu. "Chiều dài nến" là high trừ low; stop tính từ giá đóng cửa.
- **Pivot P ngày:** (high + low + close) / 3 của ngày hôm trước. Ngày tính theo UTC, tức bắt đầu lúc 7:00 sáng giờ Việt Nam.
- **Khung 4H:** nến 4H của Binance, chỉ dùng nến đã đóng. MACD 12/26/9.
- **3 Supertrend:** ATR 12 nhân 3, ATR 10 nhân 1, ATR 11 nhân 2. "Vừa chuyển xanh" là cả ba cùng xanh lần đầu sau khi chưa đồng màu.
- **CMF 20:** trung bình 20 nến của money flow volume chia cho trung bình 20 nến của volume.
- **LWTI (bộ 4):** trung bình 25 nến của (close - close 25 nến trước) chia ATR25, làm mượt EMA20; trên 0 là xanh.
- **Phá Donchian 96 (bộ 4):** chạm đỉnh 96 nến mà nến trước chưa chạm, LWTI xanh, volume trên trung bình 30 nến và nến xanh.
- **"Trong 12 nến":** tính cả nến tín hiệu lùi về tối đa 12 nến.
- **FVG:** khoảng trống giữa high của nến 1 và low của nến 3 (long). **BOS:** nến đóng cửa vượt swing gần nhất, chỉ có râu vượt thì không tính.

## Đổi chiến lược theo kiểu thị trường

Kiểu thị trường lấy từ nến 4H: ADX14 từ 20 trở lên là có trend, hướng theo EMA50/200; dưới 20 là đi ngang. Từ lúc niêm yết: 33% thời gian là trend tăng, 47% trend giảm, 20% đi ngang.

Gộp 21 chiến lược đơn lẻ, phí sàn FX:

| Hoàn cảnh | Tỉ lệ thắng | R mỗi lệnh |
|---|---|---|
| Có trend, đánh thuận | 37,6% | +0,01 |
| Đi ngang | 36,5% | -0,01 |
| Có trend, đánh ngược | 32,0% | **-0,17** |

Điều có ích nhất là **tránh đánh ngược trend**. Dữ liệu không cho thấy chiến lược đảo chiều (như Bollinger + RSI) thắng rõ khi thị trường đi ngang.

Từng bộ theo hoàn cảnh: tỉ lệ thắng, R mỗi lệnh, (số lệnh), phí sàn FX.

| Bộ | Thuận trend | Đi ngang | Ngược trend | Chuỗi thua dài nhất |
|---|---|---|---|---|
| 1 | 58.5%, +0.44 (82) | 53.3%, +0.32 (15) | không có lệnh | 4 |
| 2 | 45.3%, +0.30 (64) | 75%, +1.21 (16) | không có lệnh | 4 |
| 3 | 55.9%, +0.63 (34) | 45%, +0.31 (20) | 40%, +0.04 (20) | 6 |
| 4 | 53.8%, +0.54 (91) | 47.8%, +0.41 (23) | không có lệnh | 5 |
| 5 | 47.9%, +0.15 (447) | 46%, +0.09 (100) | không có lệnh | 11 |

**Luật app đang dùng:** có trend thì chỉ báo lệnh thuận trend, đi ngang giảm nửa rủi ro, ngược trend thì bỏ. Rủi ro tối đa mỗi lệnh: bộ 3 là 1% vốn, bộ 1 và 2 là 0,5%. Bộ 4 và 5 chỉ theo dõi: bộ 4 gần hết lời từ cuối tháng 7/2026, bộ 5 lỗ với phí Binance.

### Thử cho máy tự chọn chiến lược

Đầu mỗi tháng, từ 04/2026, máy chỉ nhìn các lệnh đã đóng trước đó để chọn chiến lược cho tháng tới. Đây là phép thử công bằng nhất trong tài liệu này, vì không dùng dữ liệu tương lai. Phí sàn FX:

| Cách làm | Số lệnh | Tỉ lệ thắng | R mỗi lệnh |
|---|---|---|---|
| Không chọn: chạy mọi chiến lược | 22671 | 35.5% | -0.053 |
| Chỉ đánh thuận trend, mọi chiến lược | 9201 | 37.4% | +0.007 |
| Chọn theo quá khứ, không xét thị trường | 2129 | 36.9% | +0.004 |
| Chọn theo quá khứ + kiểu thị trường | 2841 | 38.4% | +0.034 |

Chọn theo kiểu thị trường tốt hơn các cách còn lại, nhưng mức lời rất nhỏ và chưa đủ chắc để khẳng định không phải do may (t = 1,3). Với phí Binance thì cách này lỗ.

### 5 bộ theo từng tháng

Mỗi ô: tỉ lệ thắng (số lệnh).

| Tháng | Bộ 1 | Bộ 2 | Bộ 3 | Bộ 4 | Bộ 5 |
|---|---|---|---|---|---|
| 2025-12 | 60% (5) | 66.7% (3) | 100% (1) | 75% (4) | 26.3% (19) |
| 2026-01 | 87.5% (8) | 40% (10) | 66.7% (9) | 64.3% (14) | 46.3% (67) |
| 2026-02 | 45.5% (11) | 33.3% (9) | 0% (4) | 100% (3) | 60% (40) |
| 2026-03 | 71.4% (7) | 33.3% (3) | 57.1% (7) | 75% (8) | 37.9% (29) |
| 2026-04 | 20% (5) | 40% (5) | 50% (4) | 50% (8) | 42.9% (35) |
| 2026-05 | 57.1% (7) | 50% (6) | 0% (4) | 66.7% (6) | 40.4% (47) |
| 2026-06 | 58.3% (12) | 83.3% (6) | 57.1% (7) | 63.6% (11) | 55.8% (43) |
| 2026-07 | 50% (12) | 63.6% (11) | 33.3% (6) | 23.1% (13) | 46.3% (41) |
| 2026-08 | 57.1% (7) | 33.3% (3) | 85.7% (7) | 36.4% (11) | 33.3% (24) |
| 2026-09 | 25% (4) | 50% (6) | 42.9% (7) | 30% (10) | 46.4% (56) |
| 2026-10 | 71.4% (7) | 25% (4) | 37.5% (8) | 60% (10) | 52% (50) |
| 2026-11 | 100% (6) | 71.4% (7) | 80% (5) | 75% (8) | 68.6% (51) |
| 2026-12 | 33.3% (6) | 57.1% (7) | 20% (5) | 25% (8) | 37.8% (45) |

## Cái nào đi với cái nào

Thay đổi trung bình của tỉ lệ thắng (điểm %) khi thêm một điều kiện vào các chiến lược đã test. Cột cuối là số chiến lược-khung được cải thiện ở **cả hai** giai đoạn.

### Nên ghép

| Thêm vào | GĐ1 | GĐ2 | Cải thiện cả hai |
|---|---|---|---|
| Lọc: Pivot P ngày (#32) | +1.8 | +1.6 | 26/47 |
| Lọc: Trend 4H: EMA50/200 (#18,#20) | +2.7 | +1.2 | 25/48 |
| Đồng thuận với: EMA200+RSI50+Engulfing | +2.4 | +0.9 | 21/42 |
| Lọc: RSI đúng phía 50 (#8,#36) | +0.7 | +0.7 | 14/49 |
| Lọc: MACD 4H cùng hướng (#14) | +0.4 | +0.5 | 13/45 |
| Lọc: Trên/dưới EMA200 (#1,#8) | +1.6 | +0.2 | 15/47 |

### Không nên ghép, hoặc kết quả không ổn định

| Thêm vào | GĐ1 | GĐ2 | Cải thiện cả hai |
|---|---|---|---|
| Lọc: Phiên New York 9:30-16:00 (#61,#100) | +1.8 | -1.6 | 10/40 |
| Đồng thuận với: Breakout nến mạnh | -0.3 | -1.8 | 6/23 |
| Đồng thuận với: Anti MACD 3/10/16 | +0.0 | -2.2 | 1/11 |
| Đồng thuận với: Liquidity grab (râu quét) | +1.5 | -2.2 | 6/28 |
| Lọc: Bias nến ngày (#154) | +0.8 | -2.4 | 3/44 |
| Đồng thuận với: Sweep+Inversion FVG | +1.7 | -3.7 | 5/22 |
| Lọc: Mua dưới/bán trên giá mở ngày (#81,#87) | -4.3 | -3.8 | 0/36 |
| Đồng thuận với: Supply/Demand discount | -1.4 | -4.6 | 1/20 |
| Đồng thuận với: Sweep+BOS+FVG | +3.4 | -5.0 | 3/14 |

Đáng chú ý: "mua dưới giá mở ngày" (#81, #87) làm giảm tỉ lệ thắng ở cả hai giai đoạn. Nó ngược với logic thuận trend của phần lớn chiến lược được test.

## Ghép theo vai trò

Một hệ thống đủ bốn vai trò, mỗi vai trò chỉ lấy **một** món. Chồng nhiều indicator cùng loại (ví dụ RSI, Stochastic và MACD) chỉ lặp lại cùng một thông tin.

| Vai trò | Lấy từ nhóm | Lựa chọn |
|---|---|---|
| 1. Hướng | F, J | Trend 4H (#18, #20), pivot P (#32), EMA200 (#1, #8) |
| 2. Vị trí | C, D, I | Demand/supply (#108), FVG hoặc golden zone (#122), POC (#146) |
| 3. Tín hiệu vào | A, E, F, H | BOS sau cú quét (#149), engulfing (#8), ABC (#36), phá kênh (#28) |
| 4. Thoát và vốn | K và target của từng video | Stop sau cấu trúc, target 1,5-2R, risk tối đa 2% (#127) |

| Cặp nhóm | Đánh giá | Cơ sở |
|---|---|---|
| F + J (trend + bộ lọc) | Hợp | Đã test, bộ 1, 3 và 5 |
| H + F (breakout + trend) | Hợp | Đã test, bộ 2 và 4 |
| D + F (hồi về FVG/Fib + trend) | Hợp về logic | Đã test nhưng ít lệnh, chưa kết luận được |
| A + C (quét thanh khoản + demand) | Hợp về logic (#134, #161) | Chưa test chung |
| C + I (demand + POC) | Hợp về logic (#146) | Chưa test, cần volume theo mức giá |
| A + B (quét + phiên New York) | Hợp về logic (#61, #100) | Bộ lọc phiên New York không giúp tăng tỉ lệ thắng ở giai đoạn 2 |
| G + F (đảo chiều + trend) | Dễ xung khắc | Hai bên thường cho tín hiệu ngược nhau |
| E + H (phá giả + breakout) | Xung khắc nếu dùng cùng lúc | Cùng một cú phá, hai hướng đánh ngược nhau |

## Từng chiến lược khi đứng một mình

Phí sàn FX. Mỗi ô: tỉ lệ thắng, R mỗi lệnh, (số lệnh).

| Chiến lược | Video | 5m | 15m | 1h |
|---|---|---|---|---|
| MACD+EMA200 | #1 | 39.8%, -0.11 (822) | 39.8%, -0.08 (289) | 43.2%, +0.05 (74) |
| BB30+RSI13 về giữa | #2 | 30.6%, -0.05 (1291) | 28.3%, -0.14 (480) | 23.0%, -0.29 (174) |
| Fractal+3MA | #3 | 40.2%, -0.07 (1687) | 43.7%, +0.04 (641) | 35.3%, -0.15 (190) |
| EMA200+RSI50+Engulfing | #8 | 35.3%, -0.02 (1490) | 37.6%, +0.07 (518) | 37.9%, +0.10 (153) |
| DEMA200+Supertrend | #9, #13 | 31.1%, -0.09 (2666) | 33.6%, +0.03 (794) | 35.3%, +0.08 (201) |
| 3 Supertrend | #6 | 41.2%, -0.02 (1601) | 41.9%, +0.02 (503) | 41.8%, +0.03 (158) |
| SSL20+CMF+EMA200 | #21 | 26.2%, -0.10 (1828) | 26.6%, +0.02 (692) | 32.7%, +0.67 (150) |
| Kênh MA20 high/low | #28 | 38.3%, -0.11 (2279) | 44.0%, +0.06 (769) | 46.4%, +0.13 (183) |
| Breakout nến mạnh | #7, #43 | 38.8%, -0.13 (907) | 36.7%, -0.14 (332) | 41.4%, +0.01 (87) |
| Donchian96+LWTI+Volume | #56, #57 | 35.6%, -0.01 (734) | 39.9%, +0.11 (263) | 42.9%, +0.23 (77) |
| Anti MACD 3/10/16 | #70 | 36.7%, -0.16 (491) | 38.7%, -0.07 (168) | 36.4%, -0.11 (66) |
| EMA Trend Meter+SMI | #86 | 32.4%, -0.12 (1123) | 34.1%, -0.05 (402) | 37.5%, +0.07 (96) |
| RSI hồi về 50 theo trend | #68 | 39.3%, -0.11 (1280) | 42.1%, -0.01 (439) | 39.8%, -0.03 (113) |
| Liquidity grab (râu quét) | #48, #50, #51 | 34.3%, -0.10 (1716) | 34.1%, -0.06 (636) | 30.1%, -0.14 (176) |
| ABC breakout+RSI | #36 | 32.2%, -0.10 (484) | 37.4%, +0.08 (179) | 52.6%, +0.48 (38) |
| Sweep+BOS+FVG | #25, #34, #61, #75, #76, #83, #90, #94, #97, #126, #156 | 33.0%, -0.05 (230) | 35.5%, +0.06 (93) | 10.0%, +0.25 (20) |
| PDH/PDL+BOS+FVG | #99, #149 | 27.8%, -0.13 (18) | 20.0%, -0.22 (15) | 18.2%, +1.07 (22) |
| Sweep+Inversion FVG | #110, #114 | 32.3%, -0.05 (916) | 29.1%, -0.10 (320) | 28.6%, +0.04 (77) |
| Fakeout+Breakout+Fib | #152, #153 | 34.7%, -0.18 (150) | 41.7%, +0.00 (60) | 27.6%, -0.32 (29) |
| Supply/Demand discount | #53, #98, #108, #148 | 18.8%, -0.21 (64) | 34.8%, +0.81 (23) | 33.3%, +0.46 (6) |
| Golden zone+FVG | #47, #122, #147 | 18.9%, -0.38 (297) | 22.0%, -0.21 (123) | 30.4%, +0.25 (23) |

## Mức độ tin cậy

- Với phí sàn FX, trong 238 cách ghép tốt nhất ở giai đoạn 1 (t > 2), 163 cách (68%) còn dương ở giai đoạn 2, so với 39% của mọi cách ghép. Việc ghép có tác dụng, nhưng R trung vị còn lại chỉ +0.05.
- Với phí Binance (taker 0,05%, maker 0,02%), chỉ 3/14 cách còn dương.
- Nhiều cách ghép gần giống nhau nên các tỉ lệ trên không phải là các phép thử độc lập.
- Chỉ có hơn một năm dữ liệu của một mã, nên chưa đại diện cho mọi giai đoạn thị trường.
- "Phí sàn FX" là giả định 0,005% mỗi chiều (spread khoảng 0,35 USD/oz). Chưa tính funding, phí qua đêm và trượt giá.
- Nhiều video thiếu luật, nên một số tham số là do người viết code chọn: swing 5 nến mỗi bên, stop 2 ATR cho #2, RSI 14 khi video không nêu, stop theo swing 10 nến.
- Phần lớn chiến lược nhóm A, C, D có rất ít lệnh ở 15m và 1h. Kết quả của chúng chưa đủ để nói là tốt hay dở.
- LWTI (#56) được viết lại theo cách hiểu công thức công khai, có thể lệch nhẹ so với bản TradingView.

## Chạy lại

```bash
node research/fetch-candles.mjs /tmp/xau
pip install numpy numba
python research/backtest.py /tmp/xau ket-qua-fx.json fx
python research/backtest.py /tmp/xau ket-qua-binance.json binance
python research/regime.py /tmp/xau ket-qua-regime.json fx
node research/backtest-systems.mjs /tmp/xau   # 5 bộ, bằng đúng code của app
node research/by-timeframe.mjs /tmp/xau       # 5 bộ trên từng khung 5m, 15m, 1h
node research/report.mjs /tmp/xau             # báo cáo chuẩn: 04-bao-cao-backtest.md và trades.csv
```

Toàn bộ kết quả: [research/results.csv](../../research/results.csv)
