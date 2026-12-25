# Các nhóm chiến lược

162 video đọc được gồm 132 video có luật vào lệnh, 26 video về công cụ hoặc khái niệm, 1 video về quản lý vốn và 3 video không có nội dung dùng được. Nhiều video lặp lại cùng một ý, nên gom còn 12 nhóm.

| Nhóm | Tên | Số video | Đã backtest |
|---|---|---|---|
| A | Quét thanh khoản → phá cấu trúc → vào FVG | 21 | 15 |
| B | AMD và theo phiên | 9 | 0 |
| C | Supply/demand và order block | 33 | 4 |
| D | Hồi về FVG hoặc Fibonacci | 18 | 5 |
| E | Phá giả / liquidity grab | 12 | 3 |
| F | Thuận trend bằng indicator | 23 | 9 |
| G | Đảo chiều và phân kỳ | 6 | 3 |
| H | Breakout và mẫu hình | 11 | 5 |
| I | Volume và volume profile | 6 | 0 |
| J | Bộ lọc, bias và công cụ | 10 | 0 |
| K | Quản lý vốn | 1 | 0 |
| L | Không áp dụng cho XAUUSDT | 12 | 0 |

## A. Quét thanh khoản → phá cấu trúc → vào FVG

Giá quét đỉnh/đáy cũ, đảo chiều phá cấu trúc (BOS/CHoCH), rồi vào khi hồi về FVG. Stop sau cú quét, target là thanh khoản phía đối diện.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [25](01-tung-chien-luoc.md#v25) | False breakout, 2 lower low, FVG 50% | Khung vào lệnh không nêu; tìm support/resistance ở khung lớn hơn như 1h | Short: recent swing high (cách tác giả dùng, RR tốt hơn nhưng dễ bị quét hơn), hoặc trên resistance gốc… | Short: điểm bắt đầu của cả đợt tăng trước đó (low của cả move). Chốt 25% tại vùng ngập ngừng thứ nhất, 25%… |
| [34](01-tung-chien-luoc.md#v34) | SMC: liquidity grab + CHoCH + FVG | 1h trở lên | Long: dưới low của move, hoặc xa hơn dưới đường liquidity. Short: trên high của move, hoặc trên liquidity grab | Long: high của move gần nhất. Short: low của move gần nhất |
| [61](01-tung-chien-luoc.md#v61) | Quét liquidity 9:30-11:00, MSS và FVG | 5m (liquidity), 1m (vào lệnh) | Ngay dưới low của nến tạo FVG; an toàn hơn: dưới low của cả cú move | Liquidity high đã đánh dấu ở bước 1 (phía đối diện) |
| [75](01-tung-chien-luoc.md#v75) | Quét liquidity về FVG khung lớn | 1H hoặc Daily cho FVG lớn; khung vào lệnh không nêu | - | Liquidity đối diện, sau đó là FVG khung lớn phía bên kia (video mô tả đích giá, không đặt lệnh TP cụ thể) |
| [76](01-tung-chien-luoc.md#v76) | Chu trình liquidity và FVG (bản ngắn) | - | - | Đỉnh giá đã tạo trước đó (đích kỳ vọng, không phải lệnh TP cụ thể) |
| [83](01-tung-chien-luoc.md#v83) | Sharp liquidity sweep với hai FVG ngược | - | Có nói đặt stop nhưng không nêu vị trí | Liquidity phía đối diện (recent high; video gọi là sell side liquidity) |
| [87](01-tung-chien-luoc.md#v87) | Quét dưới daily open, BOS, vào FVG | Daily (bias), khung nhỏ hơn không nêu | Dưới recent low | Market close: giá đóng cửa của nến daily đã đánh dấu |
| [90](01-tung-chien-luoc.md#v90) | Sweep 15m, MSS 1m, vào FVG | 15m (tìm sweep) -> 1m (MSS + FVG) | Tại nến thứ 3 tạo nên FVG (video nói 'at the 3rd candle', không nói rõ low hay cạnh nào) | Swing high trên 15m |
| [94](01-tung-chien-luoc.md#v94) | Sweep + BOS đóng body + FVG | - | Dưới đáy của cú liquidity sweep | Recent high |
| [97](01-tung-chien-luoc.md#v97) | Sweep + BOS + FVG, TP Fibonacci -2/-2.5 | 30m (ví dụ) | Dưới low (đáy sweep) | Vùng đỏ của Fibonacci (video này không nói mức nào tô đỏ; n=100 cho biết là -2 đến -2.5); tốt hơn nếu… |
| [99](01-tung-chien-luoc.md#v99) | Quét PDH/PDL + BOS + FVG | 1h (PDH/PDL) -> 5m (vào lệnh) | Dưới recent low (short: trên recent high) | Previous day high đã đánh dấu (short: previous day low) |
| [101](01-tung-chien-luoc.md#v101) | HTF FVG + sweep + FVG chồng (BPR) | 1h (FVG lớn) -> 5m (vào lệnh) | Dưới recent low | Deviation 2 (vùng đỏ) của Fibonacci kéo từ đáy liquidity grab tới recent high |
| [102](01-tung-chien-luoc.md#v102) | Phá bearish FVG 4h rồi long | 4h -> khung nhỏ hơn (không nêu cụ thể) | Dưới low | Recent high |
| [106](01-tung-chien-luoc.md#v106) | Lab range: quét hai phía rồi vào FVG | - | - | High của range |
| [109](01-tung-chien-luoc.md#v109) | Quét yếu một phía, phá mạnh phía kia | - | - | - |
| [110](01-tung-chien-luoc.md#v110) | Sweep + inversion FVG | - | Tại điểm liquidity (video không tách rõ, chỉ nói stop và target đặt ở các điểm liquidity) | Tại điểm liquidity phía đối diện (suy từ cùng câu trên) |
| [114](01-tung-chien-luoc.md#v114) | Sweep + inversion FVG (đăng lại) | - | Tại điểm liquidity (không nói rõ phía nào) | Tại điểm liquidity phía đối diện (suy từ cùng câu trên) |
| [126](01-tung-chien-luoc.md#v126) | Sweep low HTF, vào FVG LTF | Hai khung: khung lớn (HTF) và khung nhỏ hơn (LTF), video không nói cụ thể khung nào | Dưới low (low của cú sweep) | High của nến trên HTF |
| [136](01-tung-chien-luoc.md#v136) | FVG 4H, sweep, CHoCH, Fibonacci golden zone | 4H (hoặc Daily) tìm FVG; 30 phút theo phần lý thuyết, 15 phút trong ví dụ để tìm sweep, CHoCH và entry | Dưới low gần nhất, tức đáy bật lên trong FVG (mức 1 của Fibonacci) | High của nhịp tạo CHoCH (mức 0 của Fibonacci) |
| [149](01-tung-chien-luoc.md#v149) | PDH/PDL sweep + BOS + FVG | 1H để đánh dấu mức, 5m để vào lệnh | Long: dưới low của cú quét; short: trên high của cú quét | Long: PDH; short: PDL |
| [156](01-tung-chien-luoc.md#v156) | Ba cách đặt take profit; sweep BOS FVG | (1) khung lớn; (2) daily; (3) không nêu | Dưới low | (1) VAH; (2) daily high hoặc low theo hướng trend; (3) vùng đỏ của Fib extension, tốt hơn nếu trùng high… |

## B. AMD và theo phiên

Đi ngang, phá giả một phía, rồi chạy phía ngược lại. Đa số gắn với giờ mở cửa New York.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [40](01-tung-chien-luoc.md#v40) | Đặc điểm 3 phiên forex | - | - | - |
| [78](01-tung-chien-luoc.md#v78) | AMD: accumulation, manipulation, distribution | - | - | - |
| [92](01-tung-chien-luoc.md#v92) | AMD 10h sáng + FVG | Nến 4h mở lúc 10:00 EST; khung vào lệnh không nêu | - | - |
| [100](01-tung-chien-luoc.md#v100) | AMD 10:00-11:30 EST + FVG | 1h (bias) -> 5m (vào lệnh) | Dưới low của cú manipulation (short: trên high) | Cơ bản: recent high. Nâng cao: Fibonacci kéo từ low manipulation tới recent high, chốt phần lớn ở -2 đến… |
| [113](01-tung-chien-luoc.md#v113) | Quét nến 1h đầu phiên mở cửa | 1h (nến mở cửa) -> khung nhỏ hơn (không nêu) | Dưới FVG (short: trên FVG) | High của nến 1h (short: low của nến 1h) |
| [118](01-tung-chien-luoc.md#v118) | Friday low bị quét vào Monday | Daily (bias) -> khung nhỏ hơn (không nêu) | - | Low của thứ Sáu |
| [130](01-tung-chien-luoc.md#v130) | Trader Kane: AMD, 50% range, inverse FVG | Daily (thiên hướng, high/low), 4H (accumulation), 1H (manipulation và entry); chỉ tìm lệnh 9:30-11:30 sáng… | Trên đỉnh cú manipulation (long: ngược lại). Sau TP1 dời stop về break even (có chỗ nói ngay dưới break even) | TP1 = 50% của nhịp manipulation/range, chốt 50% vị thế; TP2 = low của nhịp giảm ban đầu, chốt phần còn lại |
| [158](01-tung-chien-luoc.md#v158) | Accumulation, manipulation, FVG, distribution (AMD) | - | - | - |
| [159](01-tung-chien-luoc.md#v159) | AMD: range, phá giả, vào tại FVG | Hầu hết các khung; tác giả thích 4H hoặc daily | Long: dưới low của manipulation; short: trên high của manipulation | Long: high trước đó; short: low gần nhất |

## C. Supply/demand và order block

Chờ giá về vùng khởi phát của cú chạy mạnh. Khác nhau chủ yếu ở cách lọc vùng thật và vùng bẫy (inducement).

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [29](01-tung-chien-luoc.md#v29) | Order block + nến xác nhận | Mọi khung; 1h chính xác nhất theo tác giả | Long: ngay dưới order block (một ví dụ đặt dưới low của nến xác nhận). Short: ngay trên order block | Long: recent swing high. Short: recent swing low |
| [31](01-tung-chien-luoc.md#v31) | Order block 1h, nến xác nhận | 1h | Ngay dưới order block | Recent swing high |
| [38](01-tung-chien-luoc.md#v38) | Retest vùng rơi mạnh sau liquidity grab | Day trading, không nêu khung cụ thể | - | - |
| [45](01-tung-chien-luoc.md#v45) | Demand zone được xác nhận bằng BOS | - | - | - |
| [46](01-tung-chien-luoc.md#v46) | Rejection block: vùng râu nến swing | - | Long: ngay dưới vùng. Short: ngay trên vùng | Long: high của move trước. Short: recent low |
| [49](01-tung-chien-luoc.md#v49) | Lọc demand zone theo tốc độ giá về | - | - | - |
| [52](01-tung-chien-luoc.md#v52) | Chọn order block premium, bỏ OB đầu | - | Ngay trên order block | Recent low |
| [53](01-tung-chien-luoc.md#v53) | Supply/demand có BOS và FVG | - | Ngay dưới demand zone (short: ngay trên supply zone) | Đỉnh của cú move tăng (short: đáy của cú move giảm) |
| [69](01-tung-chien-luoc.md#v69) | Demand zone lọc bằng volume profile | - | - | - |
| [71](01-tung-chien-luoc.md#v71) | Indicator S/D Boring vẽ supply/demand | - | - | - |
| [82](01-tung-chien-luoc.md#v82) | Market Structure Break & Order Block indicator | - | - | - |
| [93](01-tung-chien-luoc.md#v93) | Supply & demand từ cú move mạnh | - | Dưới demand zone | Supply zone phía trên |
| [95](01-tung-chien-luoc.md#v95) | Inducement: chọn order block thật | 1h (zone) -> 15m (xác nhận) | Trên khung 1h, dưới low vừa tạo | Previous high trên 1h |
| [96](01-tung-chien-luoc.md#v96) | 3 indicator smart money TradingView | Ví dụ chart 15m cho HTF Power of Three | - | - |
| [98](01-tung-chien-luoc.md#v98) | Valid low + demand zone + RR 2.5 | - | Ngay dưới demand zone (short: trên supply zone) | Recent high (short: recent low) |
| [103](01-tung-chien-luoc.md#v103) | Chờ sweep ở demand, vào demand mới | - | Dưới low vừa tạo | Recent high |
| [104](01-tung-chien-luoc.md#v104) | Trend + quét equal lows + demand | - | Dưới demand zone (short: trên supply zone) | High của nhịp gốc (short: low của nhịp gốc) |
| [108](01-tung-chien-luoc.md#v108) | 5 bước: trend, discount, liquidity, supply/demand | 15m | Dưới demand zone (short: trên supply zone) | Recent high (short: recent low) |
| [117](01-tung-chien-luoc.md#v117) | Supply/demand lọc bằng inducement | Mọi khung; tác giả thích 1h hoặc daily | Dưới demand zone (short: trên supply zone) | Recent high (short: recent low) |
| [119](01-tung-chien-luoc.md#v119) | Chọn demand zone thật và inducement | - | - | - |
| [120](01-tung-chien-luoc.md#v120) | Ba loại nến tại supply/demand | - | Ngay dưới demand zone gốc | Supply zone (điểm người bán bắt đầu kiểm soát) |
| [123](01-tung-chien-luoc.md#v123) | Zone từ nến cao nhất/thấp nhất (Gann) | 1h | Dưới demand zone (short: trên supply zone) | Recent high (short: recent low) |
| [125](01-tung-chien-luoc.md#v125) | Zone refinement 4h xuống 1h | 4h (zone) -> 1h (refine); tối đa hai bậc dưới khung gốc | Dưới demand zone 1h đã refine (short: trên supply zone 1h) | Recent high (short: recent low) |
| [128](01-tung-chien-luoc.md#v128) | Demand zone, footprint absorption, CVD divergence | 4H trong ví dụ; nói dùng được mọi khung nhưng tác giả thích khung lớn | Dưới demand zone | Các đỉnh trước (highs) |
| [129](01-tung-chien-luoc.md#v129) | Liquidity sweep + supply zone + narrative | 4H để vẽ supply/demand; lệnh ví dụ giữ hơn 2 tuần | Short: trên các đỉnh vừa tạo (ví dụ cách entry khoảng 7%). Long: null trong video | Short: TP1 tại demand zone phía dưới, chốt 50% vị thế; 50% còn lại chốt ở mức xa hơn nếu giá phá được các… |
| [134](01-tung-chien-luoc.md#v134) | Demand zone sau liquidity sweep | - | Dưới điểm liquidity (đáy cú sweep) | Các đỉnh trước (highs) |
| [137](01-tung-chien-luoc.md#v137) | Vàng demand, DXY supply, correlation âm | - | - | - |
| [138](01-tung-chien-luoc.md#v138) | Inducement, CHoCH, sweep liquidity vào demand | - | - | - |
| [139](01-tung-chien-luoc.md#v139) | CHoCH giả, short về supply chưa mitigated | - | - | - |
| [142](01-tung-chien-luoc.md#v142) | Demand zone: risk entry và confirmation entry | Zone ở khung lớn, xác nhận và entry ở khung nhỏ hơn; không nêu số cụ thể | - | - |
| [148](01-tung-chien-luoc.md#v148) | Pullback về supply/demand sau khi đổi trend | Không nêu cho chiến lược (ví dụ pullback Bitcoin ở 4H) | Long: dưới demand zone; short: hơi trên supply zone | Long: high gần nhất; short: các low trước đó |
| [157](01-tung-chien-luoc.md#v157) | Inducement: bỏ zone giả, vào zone thật | - | Long: dưới demand zone; short: trên high của supply zone | Long: supply zone ở nến đầu của nhịp giảm; short: demand zone gốc |
| [161](01-tung-chien-luoc.md#v161) | Đa khung: sweep vào demand, phá high, retest | Daily (bias, target), 4H (zone, liquidity), 1H (xác nhận, entry) | Dưới low vừa tạo ở cú quét | Supply zone hoặc high chưa bị quét ở khung lớn |

## D. Hồi về FVG hoặc Fibonacci

Vào thuận trend tại điểm hồi: FVG, golden zone 0.618-0.79, hoặc cả hai trùng nhau.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [10](01-tung-chien-luoc.md#v10) | Fibonacci retracement pullback và chốt từng phần | - | Long: ngay dưới mức Fibonacci vừa bật (ví dụ dưới 23.6%). Khi giá vượt và retest giữ 0%, dời stop xuống… | Bán từng phần tại mỗi mức kế tiếp. Ví dụ long: 50% tại mức 0%, giữ phần còn lại. Ví dụ short: 25% tại 50%,… |
| [26](01-tung-chien-luoc.md#v26) | Fibonacci ABCD vào lệnh tại 0.88 | Ví dụ 30m; khung của backtest không nêu | Long: ngay dưới low của cả move (mức 1). Short: ngay trên high của cả move | Long: đỉnh của move (mức 0). Short: đáy của move (mức 0). Gợi ý chốt một phần tại mức 0.5 |
| [47](01-tung-chien-luoc.md#v47) | Fibonacci golden zone + FVG | - | Ngay dưới golden zone | Recent high |
| [59](01-tung-chien-luoc.md#v59) | Fibonacci golden zone cùng EMA200, anchored VWAP | 1H hoặc 4H | Ngay dưới golden zone | Đỉnh của cú move |
| [72](01-tung-chien-luoc.md#v72) | Daily open bias với FVG hai khung | Daily (bias), 1H (FVG), khung nhỏ hơn không nêu rõ | - | - |
| [74](01-tung-chien-luoc.md#v74) | FVG đảo vai chồng FVG ngược hướng | - | - | - |
| [77](01-tung-chien-luoc.md#v77) | FVG hợp lệ theo 6 điều kiện | - | Low của nến tạo FVG | High của cú move |
| [79](01-tung-chien-luoc.md#v79) | Mua FVG/OB trong discount zone | - | - | Highs (liquidity) của cú move |
| [80](01-tung-chien-luoc.md#v80) | Hai FVG ngược hướng chồng nhau | - | - | - |
| [84](01-tung-chien-luoc.md#v84) | FVG tốt: nến thứ 3 đi ngang | - | - | - |
| [85](01-tung-chien-luoc.md#v85) | Tránh FVG có nến 3 đi ngược | - | - | - |
| [88](01-tung-chien-luoc.md#v88) | FVG khung lớn và FVG khung nhỏ | - | Dưới sell side liquidity (low đã đánh dấu) | Buy side liquidity (high đã đánh dấu) |
| [121](01-tung-chien-luoc.md#v121) | Giá giảm mạnh, volume không tăng + FVG | - | Dưới FVG | Recent high |
| [122](01-tung-chien-luoc.md#v122) | Golden zone 0.618-0.79 trùng FVG | - | Dưới golden zone (dưới 0.79) | High của nhịp tăng |
| [144](01-tung-chien-luoc.md#v144) | Chọn FVG mạnh bằng mốc 50% | 1H, đối chiếu daily | - | - |
| [147](01-tung-chien-luoc.md#v147) | Chu kỳ bầu cử; daily-open sweep; Fib+FVG | (1) giữ khoảng 2 năm; (2) daily để lấy bias, 30m để vào lệnh; (3) không nêu | (1) không nêu; (2) dưới recent low; (3) long: dưới golden zone, short: trên high của nhịp giảm | (1) bán khi tới bầu cử; (2) daily close đã đánh dấu; (3) long: high của nhịp tăng, short: low của nhịp giảm |
| [152](01-tung-chien-luoc.md#v152) | Fakeout + breakout + Fib retracement | - | - | - |
| [153](01-tung-chien-luoc.md#v153) | Fakeout + breakout + Fib golden zone | - | Long: dưới low của fakeout; phía short video không nói riêng | Long: high của nhịp; phía short không nói riêng |

## E. Phá giả / liquidity grab

Đánh ngược cú phá vỡ thất bại, thường vào ngay sau nến có râu quét.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [30](01-tung-chien-luoc.md#v30) | Short fakeout sau dấu hiệu yếu | - | - | Demand area hoặc 'last swing high' theo lời video (với lệnh short thì có vẻ nói nhầm swing low) |
| [37](01-tung-chien-luoc.md#v37) | Short fakeout kênh tăng tại resistance | - | - | Support lớn trong lịch sử chart |
| [39](01-tung-chien-luoc.md#v39) | Chu kỳ Wyckoff: đi ngang, phá giả, trend | - | - | - |
| [48](01-tung-chien-luoc.md#v48) | Liquidity grab: râu quét swing, đóng lại trong | Mọi khung; khung càng lớn tín hiệu càng mạnh | Ngay dưới râu nến | Recent highs |
| [50](01-tung-chien-luoc.md#v50) | Reversal: liquidity grab, vào tại nến quét | Mọi khung; ví dụ vào ở 15m, kiểm tra vùng ở 1h | Long: ngay dưới liquidity grab. Short: ngay trên liquidity grab | Long: recent high. Short: recent low |
| [51](01-tung-chien-luoc.md#v51) | Liquidity grab tại support/resistance | - | Ngay dưới điểm thấp của liquidity grab | Recent high |
| [60](01-tung-chien-luoc.md#v60) | Stop hunt dưới support nhiều lần chạm | - | - | - |
| [65](01-tung-chien-luoc.md#v65) | Short false breakout sau cú giảm mạnh | - | - | - |
| [115](01-tung-chien-luoc.md#v115) | BOS hợp lệ phải có sweep trước | - | Ngụ ý dưới protected low; video không nêu lệnh cụ thể | - |
| [116](01-tung-chien-luoc.md#v116) | Đặt entry tại chỗ đám đông đặt stop | - | - | Recent high |
| [131](01-tung-chien-luoc.md#v131) | Fade phá vỡ biên range đi ngang | - | - | Biên đối diện của range |
| [160](01-tung-chien-luoc.md#v160) | Valid liquidity: low đã phá high trước | - | - | - |

## F. Thuận trend bằng indicator

MA, Supertrend, MACD, SSL... cho tín hiệu rõ ràng, dễ code. Điểm yếu chung: thua nhiều khi thị trường đi ngang.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [1](01-tung-chien-luoc.md#v1) | MACD cross + MA200 + support/resistance | - | Long: dưới MA200. Short: ngược lại, trên MA200. | 1.5R |
| [3](01-tung-chien-luoc.md#v3) | Williams Fractals + 3 MA pullback scalping | 1 phút (nói dùng được mọi timeframe) | Long: giá chỉ pullback dưới MA20 thì stop ngay dưới MA50; giá pullback dưới MA50 thì stop ngay dưới MA100.… | 1.5R |
| [6](01-tung-chien-luoc.md#v6) | Supertrend: 3 lớp, EMA200, hoặc Ichimoku cloud | - | - | A: 1.5R, hoặc thoát khi một trong 3 đường đổi màu. B: 1.5R, hoặc thoát khi Supertrend đổi màu. C: 1.5R,… |
| [8](01-tung-chien-luoc.md#v8) | EMA200 + RSI trên 50 + engulfing | Nói dùng được mọi timeframe, không nêu timeframe cụ thể | Khoảng cách bằng 2 lần chiều dài nến engulfing vào lệnh. | 2R |
| [9](01-tung-chien-luoc.md#v9) | DEMA200 + Supertrend | 15 phút (ví dụ DOGE/USD) | Tại đường Supertrend ở thời điểm có tín hiệu (buy signal cho long, sell signal cho short). | Không có target cố định: thoát khi Supertrend cho tín hiệu ngược. Tùy chọn: thoát ngay khi giá chạm đường… |
| [12](01-tung-chien-luoc.md#v12) | EMA8 + MA 13/21/55 crossover | Mọi timeframe, timeframe cao đáng tin hơn | - | Bán khi MA55 lên trên cùng, tức nằm trên cả ba đường còn lại. MA55 mới cắt một đường thì chưa bán. |
| [13](01-tung-chien-luoc.md#v13) | DEMA200 + Supertrend (bản ngắn) | - | Tại vị trí buy signal của Supertrend. | Thoát khi giá đóng cửa dưới Supertrend và hiện sell signal. |
| [14](01-tung-chien-luoc.md#v14) | Backtest MACD: crossover, extreme, thông số | Daily (tối ưu thông số thêm weekly) | - | S1: thoát khi histogram đổi dấu. Các chiến lược khác không nêu. |
| [15](01-tung-chien-luoc.md#v15) | EMA200 + VPN + RSI trendline break | - | Swing low trước đó. | 2R |
| [16](01-tung-chien-luoc.md#v16) | EMA50/200 + Pivot Point Supertrend | - | Tại EMA50. | Thoát khi giá chạm EMA50 (EMA50 vừa là stop vừa là điểm thoát lời). |
| [18](01-tung-chien-luoc.md#v18) | EMA50/200 + Trend Meter + ATR bands | 15 phút | Ngay dưới lower ATR band. | 2R |
| [19](01-tung-chien-luoc.md#v19) | RSI 25/SMA150 + Chandelier Exit + SuperScript | - | Long: swing low gần nhất. Short: swing high gần nhất. | 4 mức, mỗi mức chốt 25% vị thế ban đầu: 1R, 1.5R, 2R, 3R. Video không nói dời stop. |
| [20](01-tung-chien-luoc.md#v20) | EMA50/200 + Trend Meter + Volatility Oscillator | - | Swing low gần nhất. | Không có target cố định: thoát khi hàng trên cùng của Trend Meter hiện chấm đỏ. |
| [21](01-tung-chien-luoc.md#v21) | SSL Channel + CMF + Volatility Oscillator | - | Long: swing low gần nhất. Short: swing high gần nhất. | Không có target cố định: thoát khi SSL Channel cắt ngược. Tùy chọn: chốt sớm hoặc bán 50% khi giá gần key… |
| [22](01-tung-chien-luoc.md#v22) | QQE Mod + Hull Suite + Volume Oscillator | - | Recent swing low | 1.5R (reward:risk 1.5:1) |
| [28](01-tung-chien-luoc.md#v28) | Kênh MA20 high/low theo trend | - | - | - |
| [41](01-tung-chien-luoc.md#v41) | Impulse MACD: crossover vùng xa và breakout | - | Cách A: long dưới recent swing low, short trên recent swing high. Cách B: long tại previous low | Cách A: 1.5R. Cách B: 3R. Cả hai có thể thay bằng thoát động: long thoát khi đường xanh cắt xuống đường cam |
| [42](01-tung-chien-luoc.md#v42) | Bullish engulfing + baseline xanh | - | - | Thoát khi baseline chuyển đỏ |
| [64](01-tung-chien-luoc.md#v64) | Smoothed Heikin Ashi pullback | - | Tại low của vùng nến smoothed HA trước đó | 1.5R: đóng 50% và dời stop về entry; phần còn lại đóng khi smoothed HA chuyển đỏ |
| [66](01-tung-chien-luoc.md#v66) | UT Bot Alerts với Regression Candles | 30m | Ngay dưới đường đen (đường của indicator trên chart; video không gọi tên) | - |
| [67](01-tung-chien-luoc.md#v67) | The Next Pivot, SSL Hybrid, Volume Oscillator | - | Ngay dưới recent low (short: ngay trên recent high) | Recent high (short: recent low) |
| [86](01-tung-chien-luoc.md#v86) | EMA Trend Meter với Stochastic Momentum Index | 1H, 4H hoặc Daily; ví dụ 4H | Dưới recent low (short: trên recent high) | 2:1 risk/reward |
| [155](01-tung-chien-luoc.md#v155) | Multi-horizon momentum của AHL | Daily, đánh giá lại hàng tuần | - | Quy tắc gốc không nêu target, chỉ đánh giá lại hàng tuần; lệnh thật của tác giả chốt tùy ý tại all-time high |

## G. Đảo chiều và phân kỳ

Vào khi giá quá đà hoặc động lượng phân kỳ. Điểm yếu chung: bị cuốn khi trend mạnh.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [2](01-tung-chien-luoc.md#v2) | Bollinger 30 + RSI 13 mean reversion | - | - | Biến thể A: giá hồi về đường giữa (MA30). Biến thể B: chỉ nói kỳ vọng giá đảo chiều tạo higher high, không… |
| [4](01-tung-chien-luoc.md#v4) | Heikin Ashi doji reversal + Stochastic | - | - | - |
| [17](01-tung-chien-luoc.md#v17) | Divergence + EMA50 + daily pivot reversal | Không nêu timeframe chart; pivot dùng timeframe daily | Có đặt stop trên chart nhưng không nói rõ vị trí (dẫn sang video khác). | Không có mức cố định: giữ khi giá còn trên EMA50 và pivot, thoát khi giá phá xuống cả hai. Có thể bán… |
| [35](01-tung-chien-luoc.md#v35) | Momentum divergence + VBSM | - | - | - |
| [68](01-tung-chien-luoc.md#v68) | RSI 80/20 đa khung và RSI 50 pullback | Biến thể 1: 1m, xác nhận 5m và 15m; ví dụ khác 1H xác nhận bằng Daily | Biến thể 1 short: ngay trên nến tín hiệu. Biến thể 2: không nêu | Biến thể 1: đóng 50% khi RSI về mid line, phần còn lại khi giá về VWAP. Biến thể 2: không nêu |
| [70](01-tung-chien-luoc.md#v70) | Linda Raschke Anti setup bằng MACD 3/10/16 | Mọi khung; ví dụ 1H | Ngay dưới low của cú move / recent low (short: recent high). Do người làm video tự test, không phải quy… | Previous high / recent high (short: recent low) |

## H. Breakout và mẫu hình

Vào khi giá thoát khỏi vùng nén hoặc phá đỉnh/đáy của mẫu hình.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [7](01-tung-chien-luoc.md#v7) | Breakout xác nhận bằng momentum candle | - | Ngay dưới resistance vừa bị phá. Sau khi chạm 1.5R, dời stop của nửa còn lại lên mức take profit 1.5R. | Hai bước: bán 50% tại 1.5R; 50% còn lại thoát khi Chandelier Stop (ATR multiplier 2) đổi màu. |
| [11](01-tung-chien-luoc.md#v11) | Swing trade theo channel tăng | 1h hoặc daily | - | Bán khi giá chạm resistance của channel. |
| [27](01-tung-chien-luoc.md#v27) | Breakout Probability: xác suất nến kế tiếp | Bias: daily hoặc weekly; stop: 1h hoặc daily; breakout: không nêu | Mở khung lớn (1h hoặc daily), đặt stop ở mức phía dưới có xác suất bị chạm rất thấp | Không có mức cố định; đang long gần resistance mà xác suất phá low cao hơn thì thoát sớm |
| [36](01-tung-chien-luoc.md#v36) | ABC pattern breakout + lọc RSI 50 | Mọi khung; tìm support ở 1h hoặc daily | Long: dưới điểm C. Short: trên điểm C | 2R (risk:reward 1:2) |
| [43](01-tung-chien-luoc.md#v43) | Breakout chỉ vào khi thân nến đóng qua | - | - | - |
| [44](01-tung-chien-luoc.md#v44) | Breakout Probability tại resistance (bản ngắn) | - | - | - |
| [54](01-tung-chien-luoc.md#v54) | Darvas Box breakout | - | - | - |
| [56](01-tung-chien-luoc.md#v56) | LW Volatility Breakout: Donchian, LWTI, volume | 5m (vào lệnh), 1H (support/resistance) | Ngay dưới đường giữa Donchian (short: ngay trên). Nếu khoảng cách từ band đến đường giữa quá lớn thì đặt… | 2:1 risk/reward |
| [57](01-tung-chien-luoc.md#v57) | LW Volatility Breakout (bản ngắn) | 5m | Tại đường giữa của Donchian | 2:1 risk/reward |
| [58](01-tung-chien-luoc.md#v58) | Breakout range 4H, retest trên 5m | 4H (range), 5m (vào lệnh) | Ngay dưới low of day | High of day |
| [63](01-tung-chien-luoc.md#v63) | Qullamaggie: breakout sau cú tăng 30-100% | Daily | Ngay dưới low của nến daily phá resistance; sau khi chốt 1/3 thì dời về entry | Bán 1/3 sau 3-5 ngày (ví dụ: khi nến thứ 5 đóng); phần còn lại bán khi thân nến daily đóng xuống dưới SMA… |

## I. Volume và volume profile

Dùng POC, VAH, VAL hoặc độ lớn volume để chọn vị trí và xác nhận.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [33](01-tung-chien-luoc.md#v33) | Fixed Range Volume Profile và POC | - | - | - |
| [140](01-tung-chien-luoc.md#v140) | Đọc volume so với giá (3 kịch bản) | Khung lớn, ví dụ Daily | - | - |
| [143](01-tung-chien-luoc.md#v143) | Volume footprint: đọc absorption trong nến | - | - | - |
| [145](01-tung-chien-luoc.md#v145) | Volume Profile mean reversion VAL/VAH về POC | Mọi khung; tác giả ưu tiên khung lớn, ví dụ dùng weekly | - | Partial tại POC; phần còn lại khi giá sang phía đối diện (long: vùng đắt trên VAH; short: vùng rẻ dưới VAL) |
| [146](01-tung-chien-luoc.md#v146) | Volume Profile POC pullback với demand zone | - | Dưới demand zone | Partial tại VAH; phần còn lại tại recent high |
| [150](01-tung-chien-luoc.md#v150) | Value area: rejection hoặc FVG breakout | - | - | (1) mức đối diện của value area (VAH); (2) không nêu |

## J. Bộ lọc, bias và công cụ

Không phải điểm vào lệnh độc lập (trừ #24, #55 là indicator trả phí không công bố công thức). Dùng để cho phép hoặc cấm lệnh.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [5](01-tung-chien-luoc.md#v5) | Bốn nguyên tắc price action | - | - | - |
| [23](01-tung-chien-luoc.md#v23) | 4 indicator xác nhận lọc tín hiệu giả | Trend Meter: mọi khung, tốt nhất 1h hoặc daily. Donchian Trend Ribbon: mọi khung, kể cả 1m và 5m. EFMUS:… | - | - |
| [24](01-tung-chien-luoc.md#v24) | Indicator TradingLab: tín hiệu mua/bán kèm bộ lọc | Mọi khung; 3h tốt nhất theo backtest của tác giả | Lệnh theo tín hiệu: có thể đặt dưới support hoặc daily pivot, không có luật cố định. Lệnh FVG: tại swing low | Chốt một phần (ví dụ 25% đến 75%) ở mốc TP đầu, phần còn lại ở mốc TP sau; chốt một phần tại resistance tự… |
| [32](01-tung-chien-luoc.md#v32) | Pivot Point P daily làm hướng trend | Khung chart không nêu; pivot daily hoặc weekly | - | - |
| [55](01-tung-chien-luoc.md#v55) | Private indicator TradingLab, mũi tên 1H | 1H | Thoát lỗ khi indicator hiện dấu X | TP1 do indicator đưa ra: đóng 50%; TP2: đóng hết phần còn lại |
| [62](01-tung-chien-luoc.md#v62) | PDH/PDL và pre-market high/low | - | - | Mức kế tiếp trong 4 mức |
| [81](01-tung-chien-luoc.md#v81) | Bộ lọc daily open cho hướng lệnh | Daily (open), 1H (vào lệnh) | - | Liquidity phía trên (trong ví dụ long) |
| [132](01-tung-chien-luoc.md#v132) | Hướng dẫn dùng TradingView | - | - | - |
| [141](01-tung-chien-luoc.md#v141) | Xếp hạng indicator phổ biến | SMA: Daily và Weekly; Donchian: 20 phiên | - | - |
| [154](01-tung-chien-luoc.md#v154) | Daily bias từ 5 kịch bản nến daily | Daily | - | - |

## K. Quản lý vốn

Risk mỗi lệnh, ghi nhật ký, tự backtest.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [127](01-tung-chien-luoc.md#v127) | Risk 2%, compounding, backtest, journal | - | - | - |

## L. Không áp dụng cho XAUUSDT

Bitcoin on-chain, chọn cổ phiếu, chu kỳ bầu cử, quảng cáo hoặc công cụ AI.

| # | Chiến lược | Khung | Stop | Target |
|---|---|---|---|---|
| [89](01-tung-chien-luoc.md#v89) | Mua đáy Bitcoin bằng on-chain và EMA200 weekly | Weekly | - | Bán khi relative unrealized profit vào vùng đỏ (overheat) hoặc supply in profit tiến gần 100% |
| [91](01-tung-chien-luoc.md#v91) | Bitcoin supply in profit/loss on-chain | - | - | Bán khi % supply in profit gần 100% |
| [105](01-tung-chien-luoc.md#v105) | Ba tool chu kỳ Bitcoin dài hạn | - | - | Bán khi MVRV Z-Score vào vùng đỏ hoặc giá chạm đường Terminal Price (Cycle Master). Gần đường đỏ Power Law… |
| [107](01-tung-chien-luoc.md#v107) | Ba tool mua bán Bitcoin (bản ngắn) | - | - | Bán khi giá chạm đường đỏ Power Law, chạm Terminal Price, hoặc MVRV Z-Score ở vùng đỏ |
| [112](01-tung-chien-luoc.md#v112) | Copy lệnh của chính trị gia Mỹ | - | - | Bán theo lệnh bán của họ |
| [133](01-tung-chien-luoc.md#v133) | Chu kỳ bầu cử tổng thống Mỹ | Nhiều năm; mỗi lệnh giữ khoảng 2 năm | - | Bán vào kỳ bầu cử tổng thống (thoát theo thời gian) |
| [135](01-tung-chien-luoc.md#v135) | Chu kỳ bầu cử, dùng chỉnh size | Nhiều năm; mỗi lệnh giữ khoảng 2 năm | - | Bán vào kỳ bầu cử tổng thống (thoát theo thời gian) |
| [151](01-tung-chien-luoc.md#v151) | Lọc cổ phiếu theo cơ bản | - | - | - |
| [162](01-tung-chien-luoc.md#v162) | Mua khi CEO dính scandal (NVDA) | - | - | - |
| [163](01-tung-chien-luoc.md#v163) | Mua NVDA sau tin scandal CEO | - | - | - |
| [164](01-tung-chien-luoc.md#v164) | Multi-agent AI phân tích cổ phiếu | - | - | - |
| [165](01-tung-chien-luoc.md#v165) | Quảng cáo multi-agent AI giao dịch | - | - | - |
