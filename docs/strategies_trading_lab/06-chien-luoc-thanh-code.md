# Mỗi chiến lược một file code

81 chiến lược trong `public/providers/tradinglab/strategies/`, lấy từ 131 video. App và GitHub Actions chạy chung một bộ code.

- `public/backtest/`: máy chung cho mọi kênh, xem [cách thêm kênh](../providers.md).
- `scripts/rank-strategies.mjs` chạy lại mỗi ngày bằng GitHub Actions trên nến trong Firestore, ghi vào `events/ranking-XAUUSDT` và `events/ranking-BTCUSDT`.
- App: nút "Xếp hạng chiến lược", bấm "Xem backtest" thì máy đang mở app tự tải nến và tự chạy.

## Cách tính

Tín hiệu chỉ dùng nến đã đóng, vào ở giá mở nến sau hoặc chờ khớp limit tối đa 48 nến. Một nến chạm cả stop lẫn target thì tính thua. Mỗi chiến lược giữ một lệnh một lúc. Phí 0,05% khi vào/ra bằng lệnh market, 0,02% khi limit. Bảng xếp hạng chỉ lấy lệnh thuận EMA50/200 khung 4H.

- Đạt: lời ở cả hai nửa thời gian, từ 100 lệnh, t từ 2.
- Theo dõi: lời ở cả hai nửa, từ 30 lệnh.
- Lời không đều: tính chung có lời nhưng một nửa thời gian lỗ.
- Còn lại: quá ít lệnh (dưới 30) hoặc lỗ.

Mỗi mã thử 235 tổ hợp chiến lược và khung, nên vài dòng đẹp có thể chỉ do may.

## Theo chiến lược thắng nhiều nhất có lời không?

Mỗi 30 ngày chọn 3 chiến lược đứng đầu 90 ngày trước rồi theo chúng 30 ngày tiếp. Kết quả ngày 26/12/2026:

| Mã | Chọn theo | Lệnh | Thắng | Cần để hòa vốn | Mất 1 kiếm về |
|---|---|---|---|---|---|
| XAUUSDT (từ 12/2025) | tỉ lệ thắng | 176 | 45% | 51% | 0,79 |
| XAUUSDT | mức lời | 173 | 32% | 35% | 0,87 |
| BTCUSDT (15m và 1h, từ 9/2019) | tỉ lệ thắng | 2.468 | 59% | 65% | 0,76 |
| BTCUSDT | mức lời | 1.642 | 33% | 36% | 0,88 |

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
| fvg-discount-confirm.js | FVG nửa giá tốt + nến xác nhận | #77, #79 |  |
| fvg-hold-50.js | FVG giữ mốc 50% | #144 | FVG rộng tối thiểu nửa ATR. |
| divergence-pivot.js | Phân kỳ RSI + EMA50 + pivot ngày | #17, #35 | RSI 14, stop ở swing phân kỳ. |
| value-area-rejection.js | Volume Profile: bật ở mép value area | #33, #145, #150 | profile 96 nến, 30 mức giá. |
| poc-pullback.js | Volume Profile: hồi về POC theo trend | #146 | profile 96 nến. |
| impulse-zone.js | Vùng cung cầu từ cú chạy mạnh | #45, #93 | nến chạy có thân trên 1,5 ATR. |
| macd-histogram.js | MACD 12/26/9 đổi dấu | #14 | stop 2,5 ATR. |
| trend-meter-atr.js | EMA50/200 + Trend Meter | #18, #23 | Trend Meter dựng lại từ MACD 8/21/5, RSI13, RSI5, EMA5/11, EMA13/SMA36. |
| trend-meter-volatility.js | Trend Meter + Volatility Oscillator | #20 | Volatility Oscillator là thân nến so với độ lệch chuẩn 100 nến; stop ở swing. |
| daily-pivot-trend.js | Vượt pivot P ngày | #32 | stop 1,5 ATR ngoài pivot. |
| bos-after-sweep.js | Phá cấu trúc hợp lệ sau cú quét | #115, #160 | target 1,5R. |
| weak-strong-break.js | Phá yếu một phía, phá mạnh phía kia | #106, #109 | phá mạnh trong vòng 30 nến. |
| daily-bias.js | Bias theo nến ngày | #154 | stop nửa biên độ nến ngày vừa đóng. |
| multi-momentum.js | Động lượng 4 khoảng (AHL) | #155 | bỏ phần chỉnh khối lượng, stop 3 lần biên độ ngày trung bình. |
| channel-bounce.js | Kênh giá dốc | #11 | kênh rộng 2 độ lệch chuẩn, stop 1 ATR ngoài nến chạm. |
| rsi-break-vpn.js | EMA200 + VPN + RSI phá đỉnh | #15 | thay trendline trên RSI bằng đỉnh 10 nến; VPN là volume nến tăng trừ nến giảm trong 30 nến. |
| ny-reverses-london.js | New York đảo chiều London | #40 | London tính 3:00-9:30 giờ New York, phải chạy trên 2 ATR; stop 1 ATR ngoài cực trị phiên. |
| zone-slow-return.js | Supply/demand, giá về chậm | #49 | nến lớn là thân trên 1 ATR. |
| zone-volume.js | Supply/demand có volume lớn | #69 | volume cao là 1,5 lần trung bình 20 nến. |
| zone-after-sweep.js | Supply/demand sau cú quét | #103, #104, #129, #134, #161 |  |
| zone-inducement.js | Bỏ vùng gần, vào vùng xa | #52, #95, #117, #119, #157 | vùng xa là vùng còn hiệu lực nằm dưới một vùng khác đã bị xuyên qua. |
| zone-confirm.js | Supply/demand + nến xác nhận | #120, #142 | râu tối thiểu nửa nến, chờ tối đa 6 nến. |
| extreme-candle-zone.js | Vùng từ nến thấp nhất nhịp | #123 |  |
| day-level-bounce.js | Bật ở đỉnh/đáy ngày hôm trước | #62 | bỏ mức pre-market vì mã này chạy 24 giờ. |
| momentum-flag.js | Tăng mạnh, bám MA20 rồi phá | #63 | nhịp chạy trên 5 ATR trong 60 nến, đi ngang 15 nến; bỏ phần chốt 1/3. |
| baseline-volume.js | SSL Hybrid + Volume Oscillator | #67 | đường nền dùng EMA200; bỏ The Next Pivot vì không có công thức. |
| daily-open-fvg.js | Dưới giá mở ngày + FVG | #72, #81, #87 | lời tối thiểu bằng rủi ro. |
| clean-fvg.js | FVG tốt: nến 3 đi ngang | #84, #85 | nến giữa trên 1,2 ATR, nến ba dưới 0,5 ATR. |
| fvg-4h-fvg.js | FVG 4H rồi FVG khung nhỏ | #88 |  |
| fvg-4h-broken.js | Phá FVG 4H ngược chiều | #102 | tìm FVG nhỏ trong 6 nến sau khi phá; target 2R. |
| fvg-4h-choch-fib.js | FVG 4H + quét + CHoCH + Fibonacci | #136 |  |
| amd-10am.js | AMD lúc 10:00 New York | #92, #100 | range là 4 nến 5m đầu; target 2R. |
| kane-inversion.js | Trader Kane: quét + inversion FVG sáng New York | #130 | bỏ điều kiện 50% nhịp ngày và chốt từng phần. |
| stop-hunt-limit.js | Đặt lệnh chờ ở chỗ người khác đặt stop | #116 | cách đáy 0,2 ATR, stop thêm 1 ATR. |
| monday-sweeps-friday.js | Thứ Hai quét đỉnh/đáy thứ Sáu | #118 | ngày tính theo UTC. |
| choch-second-sweep.js | CHoCH rồi quét đáy thứ hai | #138 | target ở đỉnh 50 nến. |
| volume-breakout.js | Nến lớn volume cao phá swing | #140 | ngưỡng volume gấp đôi trung bình 20 nến; target 2R. |
| donchian-20.js | Phá kênh Donchian 20 | #141 | stop 2 ATR, thoát ở kênh 10 nến. |
| boring-explosive.js | Nến ngủ rồi nến nổ | #96 | nến nổ phải trên 1 ATR; target 2R. |
| msb-order-block.js | Phá cấu trúc 0,273 + order block | #82 | target 2R. |

## Video chưa thành chiến lược riêng (34)

- Không hợp để test ở đây (quản lý vốn, chu kỳ bầu cử nhiều năm): #127, #133, #135.
- Luật quá mơ hồ hoặc cần dữ liệu app không có (DXY theo phút, footprint, vùng kẻ tay): #5, #27, #30, #38, #44, #125, #128, #137, #139.
- Không có luật vào lệnh để code (công cụ, quản lý vốn, tâm lý): #24, #37, #39, #55, #60, #65, #71, #89, #91, #105, #107, #112, #132, #143, #151, #162, #163, #164, #165.
- Không xem được: #73, #111, #124.
