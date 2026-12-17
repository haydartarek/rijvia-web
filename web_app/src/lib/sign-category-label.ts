/** Localized name of the sign family a sign code belongs to. */
export function getSignCategoryLabel(
  signCode: string | null | undefined,
  t: (key: string) => string,
) {
  const prefix = (signCode ?? "").trim().toUpperCase();
  if (prefix.startsWith("A")) return t("traffic_signs.category_danger");
  if (prefix.startsWith("B")) return t("traffic_signs.category_priority");
  if (prefix.startsWith("C")) return t("traffic_signs.category_prohibition");
  if (prefix.startsWith("D")) return t("traffic_signs.category_mandatory");
  if (prefix.startsWith("E")) return t("traffic_signs.category_parking");
  return t("nav.traffic_signs");
}
