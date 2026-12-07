export type PortalSurface =
  | "login"
  | "portal-shell"
  | "session-expired"
  | "sap-error"
  | "unsupported";

export type SupportedApplication =
  | "historical-grades"
  | "academic-offer"
  | "registration-window"
  | "web-payments"
  | "registration";

export type ApplicationState =
  | "initial"
  | "results"
  | "empty"
  | "error"
  | "unknown";

export interface DetectionResult<TKind extends string> {
  readonly kind: TKind;
  readonly confidence: number;
  readonly reason: string;
}

export interface DetectedApplication {
  readonly application: SupportedApplication;
  readonly state: ApplicationState;
  readonly confidence: number;
}

export type AcademicProcessGroupId =
  | "enrollment"
  | "term"
  | "requests"
  | "online-courses"
  | "audit-graduation"
  | "student-voice"
  | "teaching-assistants";
export type AcademicProcessMode = "read-only" | "reference" | "blocked";

export interface AcademicProcessItem {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly mode: AcademicProcessMode;
  readonly detected: boolean;
}

export interface AcademicProcessGroup {
  readonly id: AcademicProcessGroupId;
  readonly label: string;
  readonly description: string;
  readonly processes: readonly AcademicProcessItem[];
}

export interface AcademicProcessesModel {
  readonly groups: readonly AcademicProcessGroup[];
  readonly detectedCount: number;
  readonly totalCount: number;
}

export type AcademicHistoryState = "unavailable" | "initial" | "results" | "empty" | "unknown";

export interface AcademicHistoryCourse {
  readonly code: string;
  readonly name: string;
  readonly period?: string;
  readonly grade?: string;
  readonly approvedCredits?: string;
  readonly attemptedCredits?: string;
  readonly points?: string;
  readonly comments?: string;
}

export interface AcademicHistoryProgram {
  readonly index: number;
  readonly label: string;
}

export interface AcademicHistoryPeriod {
  readonly index: number;
  readonly code: string;
  readonly academicYear: string;
  readonly label: string;
  readonly active: boolean;
}

export interface AcademicHistoryStatistics {
  readonly approvedCredits?: string;
  readonly attemptedCredits?: string;
  readonly points?: string;
  readonly termIndex?: string;
  readonly cumulativeIndex?: string;
}

export interface AcademicHistoryModel {
  readonly state: AcademicHistoryState;
  readonly courses: readonly AcademicHistoryCourse[];
  readonly programs?: readonly AcademicHistoryProgram[];
  readonly periods?: readonly AcademicHistoryPeriod[];
  readonly statistics?: AcademicHistoryStatistics;
  readonly pending?: AcademicHistoryPending;
}

export type AcademicHistoryPending = "opening" | "program" | "period";

export type AcademicOfferState = "unavailable" | "initial" | "results" | "empty" | "error" | "unknown";
export type AcademicOfferPending = "opening" | "searching";
export type AcademicOfferLookupState = "initial" | "results" | "empty" | "unknown";
export type AcademicOfferLookupPending = "opening" | "searching";

export interface AcademicOfferLookupOption {
  readonly index: number;
  readonly code: string;
  readonly name: string;
}

export interface AcademicOfferLookupModel {
  readonly state: AcademicOfferLookupState;
  readonly options: readonly AcademicOfferLookupOption[];
  readonly query?: string;
  readonly pending?: AcademicOfferLookupPending;
}

export interface AcademicOffering {
  readonly code: string;
  readonly name: string;
  readonly credits?: string;
  readonly period?: string;
  readonly block?: string;
  readonly blockDescription?: string;
  readonly schedule?: string;
  readonly schedules?: readonly string[];
  readonly capacity?: string;
  readonly prerequisite?: string;
  readonly prerequisiteCode?: string;
  readonly modality?: string;
  readonly firstMonthCost?: string;
}

export interface AcademicOfferModel {
  readonly state: AcademicOfferState;
  readonly offerings: readonly AcademicOffering[];
  readonly query?: string;
  readonly pending?: AcademicOfferPending;
  readonly lookup?: AcademicOfferLookupModel;
}

export type RegistrationWindowState = "unavailable" | "results" | "unknown";

export interface RegistrationWindowModel {
  readonly state: RegistrationWindowState;
  readonly startDate?: string;
  readonly startTime?: string;
  readonly endDate?: string;
  readonly endTime?: string;
  readonly pending?: "opening";
}

export type WebPaymentsState = "unavailable" | "results" | "unknown";

export interface WebPaymentsModel {
  readonly state: WebPaymentsState;
  readonly balanceAtDate?: string;
  readonly zellePayment?: string;
  readonly totalDollars?: string;
  readonly totalDebtBolivars?: string;
  readonly noPendingPayments?: boolean;
  readonly messageCount?: number;
  readonly messageListAvailable?: boolean;
  readonly pending?: "opening";
}

export interface ProntoPagoLine {
  readonly date: string;
  readonly concept: string;
  readonly amountUsd: string;
  readonly discount: boolean;
}

export type ProntoPagoStatement =
  | { readonly state: "unavailable" | "unknown" }
  | {
    readonly state: "results";
    readonly lines: readonly ProntoPagoLine[];
    readonly exchangeRate: string;
    readonly exchangeDate?: string;
    readonly totalUsd: string;
    readonly totalBs: string;
  };

export type ProntoPagoModel = ProntoPagoStatement | { readonly state: "opening" };

export interface ShellModel {
  readonly portalState: Exclude<PortalSurface, "unsupported" | "login">;
  readonly applications: readonly DetectedApplication[];
  readonly academicProcesses: AcademicProcessesModel;
  readonly academicHistory: AcademicHistoryModel;
  readonly academicOffer: AcademicOfferModel;
  readonly registrationWindow: RegistrationWindowModel;
  readonly prontoPago: ProntoPagoModel;
  readonly webPayments: WebPaymentsModel;
}
