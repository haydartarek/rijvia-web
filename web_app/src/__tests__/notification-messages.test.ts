import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import nl from "@/messages/nl.json";
import { applyPlurals } from "@/lib/plural-message";

const messages = { ar, en, fr, nl } as unknown as Record<string, Record<string, string>>;

// Every message key the backend can attach to a notification (NotificationService, AchievementService).
const BACKEND_KEYS = [
  "notif.msg.exam_passed",
  "notif.msg.exam_failed",
  "notif.msg.exam_abandoned",
  "notif.msg.sign_exam_passed",
  "notif.msg.sign_exam_failed",
  "notif.msg.sign_random_exam_passed",
  "notif.msg.sign_random_exam_failed",
  "notif.msg.weak_area",
  "notif.msg.streak_achieved",
  "notif.msg.study_reminder",
  "notif.msg.admin.new_user",
  "notif.msg.admin.exam_stats",
  "notif.msg.lesson_progress",
  "notif.msg.next_step",
  "notif.msg.achievement.first_exam",
  "notif.msg.achievement.perfect_score",
  "notif.msg.achievement.five_exams_passed",
  "notif.msg.achievement.ten_exams_passed",
  "notif.msg.achievement.passing_streak_3",
];

function render(language: string, key: string, count: number) {
  const params = {
    score: 40, total: 50, pct: 80, needed: count, days: count, passed: 3, failed: 2,
    username: "student", email: "student@example.test", category: "Priority", lesson: "Priority rules",
  };
  let text = messages[language][key];
  for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value));
  return applyPlurals(text, params, language);
}

describe("notification messages", () => {
  const cases = Object.keys(messages).flatMap((language) =>
    BACKEND_KEYS.map((key) => [language, key] as const),
  );

  it.each(cases)("%s has %s", (language, key) => {
    expect(messages[language][key]).toBeTruthy();
  });

  it.each(cases)("%s %s renders with no placeholder left, for 1, 2, 5 and 11", (language, key) => {
    for (const count of [1, 2, 5, 11]) {
      expect(render(language, key, count)).not.toMatch(/[{}]|#/);
    }
  });

  it.each([
    ["ar", 1, "منذ يوم"],
    ["ar", 2, "منذ يومين"],
    ["ar", 5, "منذ 5 أيام"],
    ["ar", 21, "منذ 21 يومًا"],
  ])("%s writes a count of %s days correctly in the study reminder", (language, count, expected) => {
    expect(render(language, "notif.msg.study_reminder", count)).toContain(expected);
  });

  it("never says '1 days' in any language", () => {
    for (const language of Object.keys(messages)) {
      for (const key of ["notif.msg.study_reminder", "notif.msg.streak_achieved", "notif.msg.exam_failed"]) {
        expect(render(language, key, 1)).not.toMatch(/\b1 (days|dagen|jours|أيام)/);
      }
    }
  });
});
