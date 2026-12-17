// Role colours for the admin screens, taken from the Rijvia identity instead of
// ad-hoc palette colours: admin = brand orange, moderator = brand navy,
// student = success green, plain user = neutral.

export const ROLE_AVATAR_CLASSES: Record<string, string> = {
  ADMIN: "bg-primary",
  MODERATOR: "bg-brand-navy",
  STUDENT: "bg-emerald-600",
  USER: "bg-muted-foreground dark:bg-gray-600",
};

export const ROLE_SELECT_CLASSES: Record<string, string> = {
  ADMIN: "border-primary/30 bg-primary/10 text-primary dark:text-brand-orange",
  MODERATOR:
    "border-brand-navy/30 bg-brand-navy/10 text-brand-navy dark:border-border dark:bg-brand-navy/40 dark:text-foreground",
  STUDENT: "border-emerald-200 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  USER: "border-border bg-muted text-foreground",
};

export function roleAvatarClass(role: string): string {
  return ROLE_AVATAR_CLASSES[role] ?? ROLE_AVATAR_CLASSES.USER;
}

export function roleSelectClass(role: string): string {
  return ROLE_SELECT_CLASSES[role] ?? ROLE_SELECT_CLASSES.USER;
}
