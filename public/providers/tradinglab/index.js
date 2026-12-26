import { defineProvider } from '../provider.js';

export default defineProvider({
  id: 'tradinglab',
  name: 'TradingLab',
  url: 'https://www.youtube.com/playlist?list=PLH-wQt3UtmKMkGuIWkrjyLW_PLeE3v7v3',
  notes: new URL('./videos.json', import.meta.url).href,
  groups: {
    A: 'quét thanh khoản + FVG', B: 'AMD/phiên', C: 'supply/demand', D: 'FVG/Fibonacci', E: 'phá giả', F: 'thuận trend bằng indicator',
    G: 'đảo chiều', H: 'breakout', I: 'volume profile', J: 'bộ lọc', K: 'quản lý vốn', L: 'không dùng cho vàng',
  },
  loadStrategies: () => import('./strategies/index.js').then((m) => m.STRATEGIES),
});
