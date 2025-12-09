import { decryptBotToken } from "@linxy/db/src/encryption";

type ChatId = bigint | number | string | null | undefined;

function normalizeChatId(chatId: ChatId): string | null {
  if (chatId === null || chatId === undefined) return null;
  if (typeof chatId === "bigint") return chatId.toString();
  if (typeof chatId === "number") return Number.isFinite(chatId) ? Math.trunc(chatId).toString() : null;
  if (typeof chatId === "string" && chatId.trim().length > 0) return chatId.trim();
  return null;
}

export async function sendTelegramMessage(encryptedToken: string | null | undefined, chatId: ChatId, text: string): Promise<boolean> {
  const normalizedChatId = normalizeChatId(chatId);
  if (!encryptedToken || !normalizedChatId || !text) return false;

  const token = decryptBotToken(encryptedToken);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: normalizedChatId,
        text
      })
    });
    return res.ok;
  } catch (error) {
    console.error("[telegram-bot] sendMessage failed", error);
    return false;
  }
}


