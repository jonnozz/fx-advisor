// Chỉ để hiện thông báo trong app đã cài. Không cache trang, vì giá và chat luôn cần mạng và để tránh chạy bản cũ.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('/'))),
  );
});
