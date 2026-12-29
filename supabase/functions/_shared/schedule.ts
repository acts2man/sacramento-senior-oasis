// Call times for the 15-minute family call. Pure code: no Deno APIs, so the
// tests in scripts/lead-followup.test.mjs run it directly.
//
// Bookable hours live in public.directory_call_settings, in local time:
//   weekly_hours  {"mon": [["09:00","12:00"],["13:00","17:00"]], ...}
//   blocked_dates ["2026-12-31"]

export const CALL_MINUTES = 15;

export interface CallSettings {
  booking_enabled: boolean;
  timezone: string;
  weekly_hours: Record<string, Array<[string, string]>>;
  blocked_dates: string[];
  slot_minutes: number;
  min_notice_minutes: number;
  days_ahead: number;
}

export interface SlotDay {
  date: string;
  slots: string[];
}

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MINUTE = 60_000;

/** Offset of `timeZone` from UTC at `at`, in ms. Pacific winter is -8h. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(at));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const local = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return local - Math.floor(at / 1000) * 1000;
}

/** Local wall-clock time on a date to a UTC timestamp, across DST changes. */
export function localToUtc(date: string, time: string, timeZone: string): number {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const guess = wall - zoneOffset(wall, timeZone);
  return wall - zoneOffset(guess, timeZone);
}

const localDate = (at: number, timeZone: string) =>
  new Date(at + zoneOffset(at, timeZone)).toISOString().slice(0, 10);

const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Open call times, grouped by local day. Empty when booking is off. */
export function openSlots(settings: CallSettings, taken: string[], now = Date.now()): SlotDay[] {
  if (!settings.booking_enabled) return [];
  const { timezone } = settings;
  const step = Math.max(CALL_MINUTES, settings.slot_minutes);
  const earliest = now + settings.min_notice_minutes * MINUTE;
  const takenAt = new Set(taken.map((t) => Date.parse(t)));
  const today = Date.parse(`${localDate(now, timezone)}T00:00:00Z`);

  const days: SlotDay[] = [];
  for (let i = 0; i <= settings.days_ahead; i++) {
    const day = new Date(today + i * 24 * 60 * MINUTE);
    const date = day.toISOString().slice(0, 10);
    if (settings.blocked_dates.includes(date)) continue;
    const slots: string[] = [];
    for (const [from, to] of settings.weekly_hours[DAY_KEYS[day.getUTCDay()]] ?? []) {
      for (let m = minutesOf(from); m + CALL_MINUTES <= minutesOf(to); m += step) {
        const at = localToUtc(date, clock(m), timezone);
        if (at >= earliest && !takenAt.has(at)) slots.push(new Date(at).toISOString());
      }
    }
    if (slots.length) days.push({ date, slots });
  }
  return days;
}

/** "Tuesday, December 29 at 10:00 AM Pacific time" */
export function formatCallTime(iso: string, timeZone = "America/Los_Angeles"): string {
  const at = new Date(iso);
  const day = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" }).format(at);
  // Newer ICU puts a narrow no-break space before AM/PM; mail clients vary.
  const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" })
    .format(at)
    .replace(/\u202f/g, " ");
  return `${day} at ${time}${timeZone === "America/Los_Angeles" ? " Pacific time" : ""}`;
}

const icsText = (s: string) => s.replace(/[\r\n]+/g, " ").replace(/([\\;,])/g, "\\$1");
const icsTime = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d{3}/g, "");

/** Fold to 75 octets per line, as RFC 5545 asks. */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > 74) {
      out.push(cur);
      cur = " ";
    }
    cur += ch;
  }
  out.push(cur);
  return out.join("\r\n");
}

/**
 * Calendar file for one call. The uid stays the same when a family changes the
 * time, and `sequence` goes up, so calendars move the event.
 */
export function callIcs(opts: {
  leadId: string;
  callAt: string;
  summary: string;
  description: string;
  sequence: number;
  now?: number;
}): string {
  const start = Date.parse(opts.callAt);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sacramento Assisted Living Directory//Calls//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:call-${opts.leadId}@sacramentoelderlycare.com`,
    `SEQUENCE:${opts.sequence}`,
    `DTSTAMP:${icsTime(opts.now ?? Date.now())}`,
    `DTSTART:${icsTime(start)}`,
    `DTEND:${icsTime(start + CALL_MINUTES * MINUTE)}`,
    `SUMMARY:${icsText(opts.summary)}`,
    `DESCRIPTION:${icsText(opts.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
