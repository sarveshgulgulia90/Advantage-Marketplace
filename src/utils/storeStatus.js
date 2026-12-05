/**
 * Computes real-time store Open/Closed status in IST (Asia/Kolkata):
 * Normal hours: Mon–Sat 10:00 AM – 8:00 PM IST, Closed Sunday.
 * Overridden immediately when Admin activates the Holiday Shutter Toggle.
 */
export function getStoreStatus(settings = {}, nowDate = new Date()) {
  if (settings && settings.holidayClosed) {
    const reason = (settings.holidayReason || "").trim();
    return {
      isOpen: false,
      isHoliday: true,
      dot: "🔴",
      badge: "Closed Today",
      shortLabel: reason ? `Closed · ${reason}` : "Closed Today (Holiday)",
      detail: reason || "Store closed today · Call 9435070738",
    };
  }

  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = {};
  for (const p of fmt.formatToParts(nowDate)) {
    parts[p.type] = p.value;
  }

  const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const day = dayMap[parts.weekday] ?? nowDate.getDay();
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute) || 0;
  const mins = hour * 60 + minute;

  const OPEN_MINS = 10 * 60;  // 10:00 AM
  const CLOSE_MINS = 20 * 60; // 8:00 PM

  if (day !== 0 && mins >= OPEN_MINS && mins < CLOSE_MINS) {
    return {
      isOpen: true,
      isHoliday: false,
      dot: "🟢",
      badge: "Open Now",
      shortLabel: "Open Now · Closes 8 PM",
      detail: "Open Now · Closes at 8:00 PM IST",
    };
  }

  let nextOpen = "Opens Tomorrow 10 AM";
  if (day === 0) {
    nextOpen = "Opens Mon 10 AM";
  } else if (mins < OPEN_MINS) {
    nextOpen = "Opens Today 10 AM";
  } else if (day === 6) {
    nextOpen = "Opens Mon 10 AM";
  }

  return {
    isOpen: false,
    isHoliday: false,
    dot: "🔴",
    badge: "Closed",
    shortLabel: `Closed · ${nextOpen}`,
    detail: `Closed Now · ${nextOpen} (Mon–Sat, 10 AM – 8 PM)`,
  };
}
