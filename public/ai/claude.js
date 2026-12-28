// Gọi Claude bằng SDK của Anthropic. Cùng interface với deepseek.js, xem index.js.
const SDK = 'https://esm.sh/@anthropic-ai/sdk@1.25.0';
const BASE_URL = 'https://gpt.teamsoclo.site';
const MODEL = 'claude-sonnet-5-6';

const ERRORS = {
  401: 'Claude key không hợp lệ.',
  403: 'Claude key không có quyền dùng model này.',
  429: 'Gửi nhanh quá, đợi chút rồi thử lại.',
  529: 'Claude đang quá tải, thử lại sau.',
};

function explain(Anthropic, err) {
  if (err instanceof Anthropic.APIUserAbortError) return err;
  if (err instanceof Anthropic.APIConnectionError) return new Error('Lỗi mạng.');
  if (!(err instanceof Anthropic.APIError)) return err;
  console.error(err);
  if (/credit balance/i.test(err.message)) return new Error('Tài khoản Claude hết tiền.');
  return new Error(ERRORS[err.status] ?? `Claude lỗi (${err.status ?? 'mất kết nối'}), thử lại sau.`);
}

/** Claude cần tin đầu là của người dùng và không nhận tin rỗng; chat tín hiệu thì toàn tin của app. */
function toThread(messages) {
  const thread = messages.filter((m) => m.content.trim());
  return thread[0]?.role === 'assistant' ? [{ role: 'user', content: '(Các tin app đã gửi trước đó)' }, ...thread] : thread;
}

export const claude = {
  name: 'Claude',
  claim: 'claudeKey',
  start({ key, system: [rules, now], tools, messages }) {
    const thread = toThread(messages);
    const request = {
      model: MODEL,
      max_tokens: 64000,
      output_config: { effort: 'medium' },
      // Bị bộ lọc an toàn chặn thì Anthropic tự chuyển sang model khác trả lời.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      // Lời dặn và công cụ giống nhau giữa các câu hỏi nên cache riêng; giờ hiện tại để sau.
      system: [{ type: 'text', text: rules, cache_control: { type: 'ephemeral' } }, { type: 'text', text: now }],
      cache_control: { type: 'ephemeral' },
      tools: tools.map(({ function: { name, description, parameters } }) => ({ name, description, input_schema: parameters })),
    };
    return {
      async next(signal, onText) {
        const { default: Anthropic } = await import(SDK);
        const client = new Anthropic({ authToken: key, baseURL: BASE_URL, dangerouslyAllowBrowser: true });
        let text = '';
        try {
          const stream = client.beta.messages.stream({ ...request, messages: thread }, { signal });
          stream.on('text', (delta) => onText((text += delta)));
          const { content, stop_reason: stop } = await stream.finalMessage();
          if (stop === 'refusal') throw new Error('Claude từ chối trả lời câu này.');
          thread.push({ role: 'assistant', content }); // giữ nguyên cả khối thinking, API cần ở vòng sau
          const calls = stop === 'tool_use' ? content.filter((b) => b.type === 'tool_use') : [];
          return { text, calls: calls.map(({ id, name, input }) => ({ id, name, args: JSON.stringify(input) })) };
        } catch (err) {
          throw explain(Anthropic, err);
        }
      },
      addResults(results) {
        thread.push({ role: 'user', content: results.map(({ id, content }) => ({ type: 'tool_result', tool_use_id: id, content })) });
      },
    };
  },
};
