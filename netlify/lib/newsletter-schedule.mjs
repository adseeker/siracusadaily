const romeWeekday = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Rome",
  weekday: "short",
});
const editionDays = new Set(["Mon", "Wed", "Fri"]);

export function isNewsletterDay(now) {
  return editionDays.has(romeWeekday.format(now));
}
