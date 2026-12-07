import "dayjs/locale/de";
import dayjs from "dayjs";
import duration from "dayjs/plugin/duration";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import relativeTime from "dayjs/plugin/relativeTime";
dayjs.extend(duration);
dayjs.extend(relativeTime);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.locale("de");

export const DATE_FORMAT = "DD.MM.YYYY";

export function formatDate(date: Date | string, template = DATE_FORMAT) {
  return dayjs(date).format(template);
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const hourStr = hours === 1 ? "1 Stunde" : `${hours.toString()} Stunden`;
  const minuteStr =
    minutes === 1 ? "1 Minute" : `${minutes.toString()} Minuten`;

  if (hours === 0) {
    return minuteStr;
  }

  if (minutes === 0) {
    return hourStr;
  }

  return `${hourStr} ${minuteStr}`;
}

export function formatRelativeTime(date: Date | string): string {
  return dayjs(date).fromNow();
}

export function getDateYear(date: Date | string): number {
  return typeof date === "string"
    ? Number(date.slice(0, 4))
    : dayjs(date).year();
}

export function isDateBefore(
  date: Date | string,
  other: Date | string,
): boolean {
  return dayjs(date).isBefore(dayjs(other));
}

export function isDateInThePast(date: Date | null | string): boolean {
  if (!date) {
    return false;
  }

  return dayjs(date).isSameOrBefore(dayjs(), "day");
}
