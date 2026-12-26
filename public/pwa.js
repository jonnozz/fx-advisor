// Cài FX Advisor như một app. File này không import gì để kịp nghe beforeinstallprompt trước khi app.js tải xong.
const button = document.getElementById('install');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null;

navigator.serviceWorker?.register('sw.js').catch(console.error);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  prompt = e;
  button.hidden = false;
});
window.addEventListener('appinstalled', () => (button.hidden = true));

// iPhone/iPad không cho web tự mở hộp cài, nên chỉ hướng dẫn.
if (isIOS && !installed) button.hidden = false;

button.addEventListener('click', async () => {
  if (!prompt) return alert('Bấm nút Chia sẻ của trình duyệt, chọn "Thêm vào MH chính", rồi bấm Thêm.');
  const current = prompt;
  prompt = null; // mỗi lần báo chỉ dùng được một lần
  button.hidden = true;
  await current.prompt();
});
