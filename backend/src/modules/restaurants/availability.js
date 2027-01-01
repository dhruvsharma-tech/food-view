const weekdayIndex = new Map([
  ['Sunday', 0], ['Monday', 1], ['Tuesday', 2], ['Wednesday', 3],
  ['Thursday', 4], ['Friday', 5], ['Saturday', 6],
]);

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function istClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    weekday: weekdayIndex.get(values.weekday),
    minuteOfDay: Number(values.hour) * 60 + Number(values.minute),
  };
}

export function isRestaurantAcceptingOrders(restaurant, date = new Date()) {
  if (!restaurant?.isOpen) return false;
  if (!restaurant.hours?.length) return true;

  const now = istClock(date);
  const currentDay = restaurant.hours.find((item) => item.weekday === now.weekday);
  if (currentDay && !currentDay.isClosed) {
    const opens = timeToMinutes(currentDay.openTime);
    const closes = timeToMinutes(currentDay.closeTime);
    const openNow = closes > opens
      ? now.minuteOfDay >= opens && now.minuteOfDay < closes
      : now.minuteOfDay >= opens || now.minuteOfDay < closes;
    if (openNow) return true;
  }

  const previousWeekday = (now.weekday + 6) % 7;
  const previousDay = restaurant.hours.find((item) => item.weekday === previousWeekday);
  if (!previousDay || previousDay.isClosed) return false;
  const opens = timeToMinutes(previousDay.openTime);
  const closes = timeToMinutes(previousDay.closeTime);
  return closes <= opens && now.minuteOfDay < closes;
}
