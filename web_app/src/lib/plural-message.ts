/**
 * Number agreement inside a translated message, e.g.
 *   "It has been {days:one=# day;other=# days}"
 *   "منذ {n:one=يوم;two=يومين;few=# أيام;many=# يومًا;other=# يوم}"
 * The form is picked with the language's CLDR plural category and `#` stands for the number.
 * Text without this syntax is returned untouched. The backend applies the same rules to the
 * push and email copy (`MessagePlurals.java`), so keep the two in step.
 */
const PLURAL_EXPRESSION = /\{(\w+):([^{}]*)\}/g;

export function pluralCategory(language: string, count: number): string {
  try {
    return new Intl.PluralRules(language).select(count);
  } catch {
    return "other";
  }
}

export function applyPlurals(
  text: string,
  params: Record<string, string | number> | undefined,
  language: string,
): string {
  if (!params || !text.includes(":")) return text;

  return text.replace(PLURAL_EXPRESSION, (expression, name: string, body: string) => {
    const raw = params[name];
    const count = typeof raw === "number" ? raw : Number(raw);
    if (raw === undefined || raw === "" || !Number.isFinite(count)) return expression;

    const forms = new Map<string, string>();
    for (const part of body.split(";")) {
      const separator = part.indexOf("=");
      if (separator > 0) forms.set(part.slice(0, separator).trim(), part.slice(separator + 1));
    }

    const form = forms.get(pluralCategory(language, count)) ?? forms.get("other");
    return form === undefined ? expression : form.replaceAll("#", String(count));
  });
}
