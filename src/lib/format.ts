const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_FILENAME_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const TIME_FILENAME_REGEX = /^(\d{2})-(\d{2})-(\d{2})\./;

/**
 * Validates that a date string is strictly YYYY-MM-DD and represents a real calendar date.
 */
export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

/**
 * Validates that a filename cannot perform path traversal and uses safe characters only.
 */
export function isSafeFilename(value: string): boolean {
  if (!SAFE_FILENAME_REGEX.test(value)) return false;
  if (value.includes("..") || value.includes("/") || value.includes("\\")) {
    return false;
  }
  return true;
}

/**
 * Formats byte counts into compact human-readable strings (e.g. "186.4 KB", "12.8 MB").
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  const decimals = exponent === 0 ? 0 : value >= 100 ? 0 : 1;
  return `${value.toFixed(decimals)} ${units[exponent]}`;
}

/**
 * Formats a YYYY-MM-DD date string for display (e.g. "Friday, Dec 25, 2026").
 */
export function formatDisplayDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Formats a YYYY-MM-DD date string into a shorter label (e.g. "Dec 25, 2026").
 */
export function formatShortDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Extracts a human-readable start time from filenames like "13-22-56.aac" -> "1:22 PM".
 */
export function extractTimeFromFilename(filename: string): string | null {
  const match = filename.match(TIME_FILENAME_REGEX);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

/**
 * Returns the uppercase file extension (e.g. "AAC"), defaulting to "AUDIO".
 */
export function extractAudioFormat(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx === -1 || idx === filename.length - 1) return "AUDIO";
  return filename.slice(idx + 1).toUpperCase();
}

/**
 * Formats seconds into mm:ss or h:mm:ss for the audio player.
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const totalSeconds = Math.floor(seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
