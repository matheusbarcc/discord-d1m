/**
 * Get the week ID in format YYYY-WW (e.g., "2024-12")
 * This ensures each week has a unique identifier
 */
export function getCurrentWeekId(): string {
  const now = new Date();
  const year = now.getFullYear();

  // Get the week number of the year
  const firstDayOfYear = new Date(year, 0, 1);
  const pastDaysOfYear = (now.getTime() - firstDayOfYear.getTime()) / 86400000;
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);

  return `${year}-${String(weekNumber).padStart(2, '0')}`;
}

/**
 * Generate a random number between 0 and 1,000,000 (inclusive)
 */
export function generateRoll(): number {
  return Math.floor(Math.random() * 1000001);
}

/**
 * Format a timestamp to a readable date string in GMT-3
 */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short'
  });
}

/**
 * Get the next Sunday at the specified time in GMT-3
 */
export function getNextGameDate(hour: number, minute: number): Date {
  const now = new Date();
  const next = new Date(now);

  // Set to GMT-3 timezone
  const offset = -3 * 60; // GMT-3 in minutes
  const localOffset = now.getTimezoneOffset();
  const diff = offset - localOffset;

  next.setMinutes(next.getMinutes() + diff);
  next.setHours(hour, minute, 0, 0);

  // If it's already past Sunday this week, move to next Sunday
  const daysUntilSunday = (7 - next.getDay()) % 7;
  if (daysUntilSunday > 0 || (daysUntilSunday === 0 && now >= next)) {
    next.setDate(next.getDate() + (daysUntilSunday || 7));
  }

  return next;
}
