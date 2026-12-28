// Các AI trả lời được trong chat, xếp theo thứ tự ưu tiên. Tài khoản có key nào (custom claim, scripts/seed.mjs gắn) thì dùng AI đó.
import { claude } from './claude.js';
import { deepseek } from './deepseek.js';

/**
 * @typedef {object} AI
 * @property {string} name
 * @property {string} claim  tên custom claim chứa key
 * @property {(o: { key: string, system: string[], tools: object[], messages: { role: string, content: string }[] }) => Chat} start
 *
 * Chat giữ lịch sử của một lượt hỏi theo định dạng riêng của AI đó. args là chuỗi JSON.
 * @typedef {object} Chat
 * @property {(signal: AbortSignal, onText: (text: string) => void) => Promise<{ text: string, calls: { id: string, name: string, args: string }[] }>} next
 * @property {(results: { id: string, content: string }[]) => void} addResults
 */

/** @type {AI[]} */
const AIS = [claude, deepseek];

export const pickAI = (claims) => AIS.find((ai) => claims[ai.claim]);
