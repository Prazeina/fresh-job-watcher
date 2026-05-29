import { Role } from "../types";

function creds() {
  return {
    token: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID,
  };
}

export function telegramConfigured(): boolean {
  const { token, chatId } = creds();
  return Boolean(token && chatId);
}

export async function sendTelegram(text: string): Promise<void> {
  const { token, chatId } = creds();
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram sendMessage failed: HTTP ${res.status} ${body}`);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatRole(role: Role): string {
  const title = escapeHtml(role.title);
  const company = escapeHtml(role.company);
  const location = escapeHtml(role.location);
  const url = escapeHtml(role.url);
  const fit = role.score ? ` · ${role.score} skill match${role.score === 1 ? "" : "es"}` : "";
  return `<b>${title}</b>\n${company} — ${location}${fit}\n<a href="${url}">Apply</a>`;
}

// Telegram caps a message at 4096 chars, so we pack roles into batched messages.
export async function notifyNewRoles(roles: Role[]): Promise<void> {
  if (roles.length === 0) return;

  const header = `<b>${roles.length} new role${roles.length === 1 ? "" : "s"}</b>`;
  const blocks = [header, ...roles.map(formatRole)];

  const messages: string[] = [];
  let current = "";
  for (const block of blocks) {
    const candidate = current ? `${current}\n\n${block}` : block;
    if (candidate.length > 3500) {
      if (current) messages.push(current);
      current = block;
    } else {
      current = candidate;
    }
  }
  if (current) messages.push(current);

  for (const msg of messages) {
    await sendTelegram(msg);
  }
}
