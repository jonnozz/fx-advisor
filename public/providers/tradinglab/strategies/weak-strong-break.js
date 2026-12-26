// Phá yếu một phía, phá mạnh phía kia. Video: #106, #109.
// Giả định thêm vì video không nêu rõ: phá mạnh trong vòng 30 nến.
import { sweep } from '../../../backtest/lib.js';

export default {
  id: 'weak-strong-break',
  name: 'Phá yếu một phía, phá mạnh phía kia',
  videos: [106, 109],
  rules: 'Râu quét đáy nhưng thân đóng lại bên trong, rồi nến đóng trên đỉnh để lại FVG. Vào khi hồi về FVG, target ở đỉnh.',
  signals(x) {
    return sweep(x, { entry: 'fvg', span: 30, look: 50, minRr: 0.5, closeInside: true });
  },
};
