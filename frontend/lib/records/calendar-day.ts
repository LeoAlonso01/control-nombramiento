import { isValidIsoDate } from "./contracts.ts";

/** Obtiene el día de una fecha de PocketBase sin cambiar de zona horaria. */
export function recordCalendarDay(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}(?:$|[ T](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?Z?$)/.test(value)) return null;
  const day = value.slice(0, 10);
  return isValidIsoDate(day) ? day : null;
}
