import { translateMessage } from "@/lib/messages";
import { getRequestLocale } from "@/lib/server/request-locale";

export async function generateAuthMetadata(titleKey: string) {
  return { title: translateMessage(await getRequestLocale(), titleKey) };
}
