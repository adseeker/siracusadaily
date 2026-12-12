import assert from "node:assert/strict";
import test from "node:test";

import { runDeliveryWatchdog } from "../netlify/functions/newsletter-delivery-watchdog.mjs";
import { runRecovery } from "../netlify/functions/newsletter-recovery.mjs";
import { isNewsletterDay } from "../netlify/lib/newsletter-schedule.mjs";

test("la cadenza usa il giorno di Roma, anche a cavallo della mezzanotte UTC", () => {
  assert.equal(isNewsletterDay(new Date("2026-12-13T23:01:00Z")), true);
  assert.equal(isNewsletterDay(new Date("2026-12-14T23:01:00Z")), false);
});

for (const [season, monday, recoveryAt, watchdogAt] of [
  ["ora solare", "2026-12-14", "06:30", "08:00"],
  ["ora legale", "2026-08-24", "05:30", "07:00"],
]) {
  test(`recovery e controllo consegna solo lun/mer/ven (${season})`, async () => {
    for (const [run, time] of [[runRecovery, recoveryAt], [runDeliveryWatchdog, watchdogAt]]) {
      for (let offset = -1; offset <= 6; offset += 1) {
        const now = new Date(Date.parse(`${monday}T${time}:00Z`) + offset * 86400000);
        const expected = [0, 2, 4].includes(offset);
        let calls = 0;
        const result = await run({
          now,
          token: expected ? "test-token" : "",
          fetchImpl: async () => {
            calls += 1;
            return new Response(null, { status: 204 });
          },
        });
        assert.equal(result.triggered, expected, now.toISOString());
        assert.equal(result.reason, expected ? undefined : "off-day");
        assert.equal(calls, Number(expected), now.toISOString());
      }
    }
  });
}
