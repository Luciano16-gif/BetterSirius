const SHELL_ROUTES = [
  "home",
  "academic",
  "enrollment",
  "term",
  "requests",
  "historical-grades",
  "period-grades",
  "academic-offer",
  "registration-window",
  "pronto-pago",
  "web-payments",
] as const;

const STORAGE_KEY = "better-sirius:location";
const MAX_TEXT_LENGTH = 200;

export type ShellRoute = (typeof SHELL_ROUTES)[number];

export interface SavedHistoryPeriod {
  readonly code: string;
  readonly academicYear: string;
}

export interface SavedLocation {
  readonly route: ShellRoute;
  readonly program?: string;
  readonly period?: SavedHistoryPeriod;
}

export function isShellRoute(value: unknown): value is ShellRoute {
  return typeof value === "string" && (SHELL_ROUTES as readonly string[]).includes(value);
}

export function tabStorage(view: Window): Storage | undefined {
  try {
    return view.sessionStorage;
  } catch {
    return undefined;
  }
}

export function readSavedLocation(storage: Storage | undefined): SavedLocation | undefined {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isShellRoute(parsed.route)) return undefined;
    const program = boundedText(parsed.program);
    const period = isRecord(parsed.period) ? savedPeriod(parsed.period) : undefined;
    return {
      route: parsed.route,
      ...(program ? { program } : {}),
      ...(period ? { period } : {}),
    };
  } catch {
    return undefined;
  }
}

export function writeSavedLocation(storage: Storage | undefined, location: SavedLocation): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(location));
  } catch {}
}

function savedPeriod(value: Record<string, unknown>): SavedHistoryPeriod | undefined {
  const code = boundedText(value.code);
  const academicYear = boundedText(value.academicYear);
  return code && academicYear ? { code, academicYear } : undefined;
}

function boundedText(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_TEXT_LENGTH ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
