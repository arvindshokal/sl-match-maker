const WEEKDAY_TO_INDEX = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function partsInZone(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const bag = {};
  for (const p of fmt.formatToParts(date)) {
    if (p.type !== 'literal') bag[p.type] = p.value;
  }
  // hour12:false can still yield "24" in some engines for midnight
  let hour = Number(bag.hour);
  if (hour === 24) hour = 0;
  return {
    weekday: WEEKDAY_TO_INDEX[bag.weekday],
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour,
    minute: Number(bag.minute),
    second: Number(bag.second),
    dateKey: `${bag.year}-${bag.month}-${bag.day}`,
  };
}

/** Wall-clock now in a timezone. */
export function zonedNow(timeZone = 'Asia/Kolkata') {
  return partsInZone(new Date(), timeZone);
}

/**
 * Build a Date for y-m-d h:m in the given IANA timezone.
 */
export function zonedDateTime(year, month, day, hour, minute, timeZone) {
  let utcGuess = Date.UTC(year, month - 1, day, hour, minute, 0);
  for (let i = 0; i < 4; i++) {
    const seen = partsInZone(new Date(utcGuess), timeZone);
    const desired = Date.UTC(year, month - 1, day, hour, minute, 0);
    const actual = Date.UTC(
      seen.year,
      seen.month - 1,
      seen.day,
      seen.hour,
      seen.minute,
      0
    );
    utcGuess += desired - actual;
  }
  return new Date(utcGuess);
}

export function minutesBetween(a, b) {
  return (a.getTime() - b.getTime()) / 60000;
}
