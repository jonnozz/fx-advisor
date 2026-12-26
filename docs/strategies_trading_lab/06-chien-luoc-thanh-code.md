# Mỗi chiến lược một file code

47 chiến lược trong `public/strategies/`, lấy từ 80 video. App và GitHub Actions chạy chung một bộ code.

- `lib.js`: chỉ báo, mẫu hình, mô phỏng lệnh. `league.js`: backtest tất cả rồi xếp hạng.
- `scripts/rank-strategies.mjs` chạy lại mỗi ngày bằng GitHub Actions trên nến trong Firestore, ghi vào `events/ranking-XAUUSDT` và `events/ranking-BTCUSDT`.
- App: nút "Xếp hạng chiến lược", bấm "Xem backtest" thì máy đang mở app tự tải nến và tự chạy.

## Cách tính

Tín hiệu chỉ dùng nến đã đóng, vào ở giá mở nến sau hoặc chờ khớp limit tối đa 48 nến. Một nến chạm cả stop lẫn target thì tính thua. Mỗi chiến lược giữ một lệnh một lúc. Phí 0,05% khi vào/ra bằng lệnh market, 0,02% khi limit. Bảng xếp hạng chỉ lấy lệnh thuận EMA50/200 khung 4H.

- Đạt: lời ở cả hai nửa thời gian, từ 100 lệnh, t từ 2.
- Theo dõi: lời ở cả hai nửa, từ 30 lệnh.
- Còn lại: không dùng hoặc quá ít lệnh.

Mỗi mã thử khoảng 140 tổ hợp chiến lược và khung, nên vài dòng đẹp có thể chỉ do may.

## Theo chiến lược thắng nhiều nhất có lời không?

Mỗi 30 ngày chọn 3 chiến lược đứng đầu 90 ngày trước rồi theo chúng 30 ngày tiếp. Kết quả ngày 26/12/2026:

| Mã | Chọn theo | Lệnh | Thắng | Cần để hòa vốn | Mất 1 kiếm về |
|---|---|---|---|---|---|
| XAUUSDT (từ 12/2025) | tỉ lệ thắng | 178 | 43% | 48% | 0,81 |
| XAUUSDT | mức lời | 203 | 30% | 32% | 0,91 |
| BTCUSDT (15m và 1h, từ 9/2019) | tỉ lệ thắng | 1.698 | 45% | 50% | 0,81 |
| BTCUSDT | mức lời | 1.767 | 34% | 34% | 0,96 |

Cả bốn cách đều lỗ sau phí.

## Danh sách

| File | Chiến lược | Video | Giả định thêm |
|---|---|---|---|
| macd-ema200.js | MACD cắt + EMA200 | #1 |  |
| bollinger-rsi.js | Bollinger 30 + RSI 13 về giữa | #2 |  |
| fractal-3ma.js | Williams Fractal + 3 MA | #3 |  |
| engulfing-ema200.js | Engulfing + EMA200 + RSI 50 | #8 |  |
| dema-supertrend.js | DEMA200 + Supertrend | #9, #13 |  |
| three-supertrend.js | 3 Supertrend | #6 |  |
| ssl-cmf.js | SSL Channel + CMF + EMA200 | #21 |  |
| ma20-channel.js | Kênh MA20 high/low | #28 |  |
| strong-breakout.js | Breakout bằng nến mạnh | #7, #43 |  |
| donchian-lwti.js | Donchian 96 + LWTI + volume | #56, #57 |  |
| anti-macd.js | Anti setup, MACD 3/10/16 | #70 |  |
| trend-meter-smi.js | EMA Trend Meter + SMI | #86 |  |
| rsi50-pullback.js | RSI hồi về 50 theo trend | #68 |  |
| liquidity-grab.js | Liquidity grab bằng râu nến | #48, #50, #51 |  |
| abc-breakout.js | Mẫu ABC + RSI 50 | #36 |  |
| sweep-bos-fvg.js | Quét thanh khoản + phá cấu trúc + FVG | #25, #34, #61, #75, #76, #83, #90, #94, #97, #126, #156 |  |
| daily-level-sweep.js | Quét đỉnh/đáy ngày hôm trước + FVG | #99, #149 |  |
| sweep-inversion-fvg.js | Quét thanh khoản + inversion FVG | #110, #114 |  |
| fakeout-fib.js | Phá giả + phá thật + Fibonacci 0,618 | #152, #153 |  |
| supply-demand.js | Supply/demand vùng giá tốt | #53, #98, #108, #148 |  |
| golden-zone-fvg.js | Fibonacci golden zone + FVG | #47, #122, #147 |  |
| ha-doji-stoch.js | Heikin Ashi doji + Stochastic | #4 | Stochastic 14/3 mức 20/80, stop ở đáy 10 nến, target 1,5R. |
| ma-ribbon.js | EMA8 + MA 13/21/55 | #12 | SMA, stop 2,5 ATR. |
| pivot-supertrend.js | EMA50/200 + Pivot Point Supertrend | #16 | pivot 2, ATR 10, hệ số 3. |
| chandelier-rsi.js | Chandelier Exit + RSI 25/SMA150 | #19 | bỏ SuperScript vì không có công thức; một target 2R thay cho 4 mức chốt. |
| qqe-hull.js | QQE + Hull 180 + Volume Oscillator | #22 | QQE gần đúng bằng RSI6 làm mượt 5, ngưỡng 5. |
| fib-abcd.js | Fibonacci ABCD vào ở 0,88 | #26 |  |
| order-block-confirm.js | Order block + nến xác nhận | #29, #31 | order block là nến ngược chiều cuối cùng trước cú phá swing. |
| impulse-macd.js | Impulse MACD vùng xa | #41 | mức xa là 1 ATR. |
| engulfing-baseline.js | Engulfing + baseline | #42 | baseline là đường giữa 26 nến (Kijun), stop 1 ATR dưới nến. |
| rejection-block.js | Rejection block | #46 | râu tối thiểu nửa nến, giá phải chạy 2 ATR. |
| darvas-box.js | Darvas Box | #54 | hộp cao dưới 2,5 ATR, nhịp trước đó trên 3 ATR. |
| range-break-retest.js | Phá range rồi hồi về test | #58 | range cao dưới 5 ATR. |
| fib-ema200.js | Golden zone trùng EMA200 | #10, #59 | bỏ anchored VWAP. |
| smoothed-ha.js | Smoothed Heikin Ashi pullback | #64 |  |
| ut-bot.js | UT Bot trên Heikin Ashi | #66 | bỏ regression candles. |
| balanced-price-range.js | Hai FVG ngược chiều chồng nhau | #74, #80, #101 |  |
| amd-range-fvg.js | AMD: đi ngang, phá giả, FVG | #78, #158, #159 | range cao dưới 4 ATR, bật lại trong 12 nến. |
| range-fade.js | Đánh ngược cú phá biên range | #131 | range 40 nến cao dưới 5 ATR; đợi đóng lại bên trong mới vào. |
| ny-first-hour.js | Quét biên giờ đầu phiên New York | #113 | vào khi nến quét đóng cửa, không chờ FVG. |
| low-volume-sweep.js | Rơi qua thanh khoản nhưng volume thấp | #121 |  |
| fvg-discount-confirm.js | FVG nửa giá tốt + nến xác nhận | #77 |  |
| fvg-hold-50.js | FVG giữ mốc 50% | #144 | FVG rộng tối thiểu nửa ATR. |
| divergence-pivot.js | Phân kỳ RSI + EMA50 + pivot ngày | #17, #35 | RSI 14, stop ở swing phân kỳ. |
| value-area-rejection.js | Volume Profile: bật ở mép value area | #33, #145, #150 | profile 96 nến, 30 mức giá. |
| poc-pullback.js | Volume Profile: hồi về POC theo trend | #146 | profile 96 nến. |
| impulse-zone.js | Vùng cung cầu từ cú chạy mạnh | #45, #93 | nến chạy có thân trên 1,5 ATR. |

## Video chưa thành chiến lược riêng (85)

- Luật đủ rõ, còn code thêm được: #14, #23, #32, #115, #127, #133, #135, #154, #155, #160.
- Luật chỉ rõ một phần, muốn code phải tự đoán thêm: #5, #11, #15, #18, #20, #27, #30, #38, #40, #44, #49, #52, #62, #63, #67, #69, #72, #79, #81, #82, #84, #85, #87, #88, #92, #95, #96, #100, #102, #103, #104, #106, #109, #116, #117, #118, #119, #120, #123, #125, #128, #129, #130, #134, #136, #137, #138, #139, #140, #141, #142, #157, #161.
- Không có luật vào lệnh để code (công cụ, quản lý vốn, tâm lý): #24, #37, #39, #55, #60, #65, #71, #89, #91, #105, #107, #112, #132, #143, #151, #162, #163, #164, #165.
- Không xem được: #73, #111, #124.
