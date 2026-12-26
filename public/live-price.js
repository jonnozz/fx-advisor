const SILENT_MS = 60_000; // im lặng lâu hơn mức này coi như đứt kết nối

/** Theo dõi giá qua socket. onChange({ price, changePercent, time }) khi có giá, onChange(null) khi mất kết nối. */
export function watchPrice(symbol, onChange) {
  let socket;
  let timer;
  let retries = 0;
  let stopped = false;

  function connect() {
    socket = new WebSocket(`wss://fstream.binance.com/market/ws/${symbol.toLowerCase()}@ticker`);
    const mine = socket;
    const reconnect = () => {
      if (stopped || mine !== socket) return;
      socket = null;
      mine.close();
      onChange(null);
      clearTimeout(timer);
      timer = setTimeout(connect, Math.min(1000 * 2 ** retries++, 30_000));
    };
    const waitForData = () => {
      clearTimeout(timer);
      timer = setTimeout(reconnect, SILENT_MS);
    };
    mine.onmessage = (e) => {
      if (stopped || mine !== socket) return;
      const data = JSON.parse(e.data);
      if (data.e !== '24hrTicker') return;
      retries = 0;
      waitForData();
      onChange({ price: data.c, changePercent: Number(data.P), time: data.E });
    };
    mine.onclose = reconnect;
    waitForData();
  }

  connect();
  return () => {
    stopped = true;
    clearTimeout(timer);
    socket?.close();
  };
}
