# Kênh dạy trade (provider)

Mỗi kênh là một thư mục trong `public/providers/` theo cùng một interface, khai báo ở [provider.js](../public/providers/provider.js). Máy backtest, bảng xếp hạng và bot chỉ dùng interface, nên thêm kênh không phải sửa chúng.

```
public/
  backtest/            máy chung: chỉ báo, mô phỏng lệnh (lib.js), xếp hạng (league.js)
  providers/
    provider.js        interface: Provider, Strategy, Signal, Video
    index.js           danh sách kênh
    tradinglab/
      index.js         thông tin kênh
      videos.json      ghi chú từng video
      strategies/      mỗi chiến lược một file, index.js gom lại
```

## Thêm một kênh, ví dụ TradingWithSam

1. Tạo `public/providers/tradingwithsam/index.js`:

```js
import { defineProvider } from '../provider.js';

export default defineProvider({
  id: 'tradingwithsam',
  name: 'TradingWithSam',
  url: 'https://www.youtube.com/@...',
  notes: new URL('./videos.json', import.meta.url).href,
  groups: { A: 'breakout' },
  loadStrategies: () => import('./strategies/index.js').then((m) => m.STRATEGIES),
});
```

2. Tạo `videos.json`, mỗi video tối thiểu có `n` (số thứ tự), `id` (mã YouTube), `title`, `name`, `summary`, `group`.

3. Mỗi chiến lược một file trong `strategies/`, rồi gom vào `strategies/index.js` (`export const STRATEGIES = [...]`):

```js
export default {
  id: 'breakout-20',
  name: 'Phá đỉnh 20 nến',
  videos: [1],
  rules: 'Đóng cửa vượt đỉnh 20 nến thì mua. Stop 2 ATR, target 2R.',
  signals(x) {
    return x.market((i, s) => s * (x.c[i] - (s > 0 ? x.high(20) : x.low(20))[i - 1]) > 0, (i, s) => x.c[i] - s * 2 * x.atr[i], { rr: 2 });
  },
};
```

4. Thêm kênh vào mảng `PROVIDERS` trong `public/providers/index.js`.

5. Chạy `npm run check`, rồi deploy. Push lên `main` thì GitHub tự backtest và xếp hạng cả kênh mới.

## `npm run check` kiểm tra gì

Lệnh này chạy tự động trước mỗi lần deploy và trước mỗi lần xếp hạng, sai thì dừng lại:

- Kênh và chiến lược đủ thông tin, id đúng dạng và không trùng.
- Video mà chiến lược dẫn ra có trong ghi chú.
- Tín hiệu đúng dạng, có cách thoát lệnh.
- Tín hiệu cũ không đổi khi có thêm nến, tức là chiến lược không nhìn trước tương lai.

Mã chiến lược trong toàn app có dạng `kênh/chiến-lược`, ví dụ `tradinglab/macd-ema200`, nên hai kênh đặt trùng tên cũng không lẫn.
