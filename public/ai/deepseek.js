// Gọi DeepSeek: đọc stream, gom chữ và lời gọi công cụ. Cùng interface với claude.js, xem index.js.
const MODEL = 'deepseek-flash';

async function complete(key, tools, messages, signal, onText) {
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: MODEL, stream: true, messages, tools }),
  });
  if (!res.ok) {
    throw new Error(
      { 401: 'DeepSeek key không hợp lệ.', 402: 'Tài khoản DeepSeek hết tiền.', 429: 'Gửi nhanh quá, đợi chút rồi thử lại.' }[res.status] ??
        `DeepSeek lỗi (${res.status}), thử lại sau.`,
    );
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  const message = { role: 'assistant', content: '', reasoning_content: '' };
  const calls = [];
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (!data || data === '[DONE]') continue;
      const delta = JSON.parse(data).choices?.[0]?.delta ?? {};
      message.reasoning_content += delta.reasoning_content ?? '';
      for (const part of delta.tool_calls ?? []) {
        const call = (calls[part.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
        call.id ||= part.id ?? '';
        call.function.name += part.function?.name ?? '';
        call.function.arguments += part.function?.arguments ?? '';
      }
      if (delta.content) onText((message.content += delta.content));
    }
  }
  if (calls.length) message.tool_calls = calls;
  return message;
}

export const deepseek = {
  name: 'DeepSeek',
  claim: 'deepseekKey',
  start({ key, system, tools, messages }) {
    const thread = [{ role: 'system', content: system.join('') }, ...messages];
    return {
      async next(signal, onText) {
        const message = await complete(key, tools, thread, signal, onText);
        thread.push(message);
        return { text: message.content, calls: (message.tool_calls ?? []).map((c) => ({ id: c.id, name: c.function.name, args: c.function.arguments })) };
      },
      addResults(results) {
        for (const { id, content } of results) thread.push({ role: 'tool', tool_call_id: id, content });
      },
    };
  },
};
