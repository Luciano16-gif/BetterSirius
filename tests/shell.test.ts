import { afterEach, describe, expect, it, vi } from "vitest";
import { SHELL_HOST_ID } from "../src/core/constants";
import type { ShellModel } from "../src/core/types";
import { academicProcessCatalog } from "../src/academic/processes";
import { mountBetterSiriusShell } from "../src/ui/shell";

const readyModel: ShellModel = {
  portalState: "portal-shell",
  applications: [{ application: "historical-grades", state: "results", confidence: 1 }],
  academicProcesses: academicProcessCatalog(true),
  academicHistory: {
    state: "results",
    courses: [{ period: "2026-S1", code: "SYN-204", name: "Materia sintética", grade: "A", approvedCredits: "4" }],
  },
  academicOffer: { state: "initial", offerings: [] },
  registrationWindow: {
    state: "results",
    startDate: "31.08.2099",
    startTime: "19:00:00",
    endDate: "01.09.2099",
    endTime: "24:00:00",
  },
  prontoPago: { state: "unavailable" },
  webPayments: {
    state: "results",
    balanceAtDate: "125,00",
    zellePayment: "25,00",
    totalDollars: "100,00",
    totalDebtBolivars: "9.999,99",
    noPendingPayments: false,
    messageCount: 2,
    messageListAvailable: true,
  },
};

afterEach(() => {
  document.documentElement.innerHTML = "<head></head><body></body>";
});

describe("responsive shell", () => {
  it("mounts without removing the original document", () => {
    document.body.innerHTML = '<main id="sap-original">Synthetic SAP content</main>';
    const controller = mountBetterSiriusShell(document, readyModel);
    const host = document.getElementById(SHELL_HOST_ID);

    expect(document.getElementById("sap-original")).not.toBeNull();
    expect(host?.shadowRoot?.textContent).toContain("Procesos Académicos");
    expect(host?.shadowRoot?.querySelector(".navigation")?.textContent).not.toContain("Historial");
    expect(host?.shadowRoot?.querySelector("[data-panel='home'] form")).toBeNull();
    controller.dispose();
  });

  it("always provides a round trip to the untouched UI", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const host = document.getElementById(SHELL_HOST_ID) as HTMLElement;
    const originalButton = host.shadowRoot?.querySelector<HTMLButtonElement>("[data-show-original]");
    const returnButton = host.shadowRoot?.querySelector<HTMLButtonElement>(".return-button");
    const viewport = host.shadowRoot?.querySelector<HTMLElement>(".viewport");

    expect(document.querySelector('meta[name="viewport"]')?.getAttribute("content")).toBe(
      "width=device-width, initial-scale=1, viewport-fit=cover",
    );

    originalButton?.click();
    expect(host.dataset.mode).toBe("original");
    expect(returnButton?.hidden).toBe(false);
    expect(viewport?.hidden).toBe(true);
    expect(viewport?.style.display).toBe("none");
    expect(host.style.width).toBe("max-content");
    expect(host.style.height).toBe("max-content");
    expect(document.querySelector('meta[name="viewport"]')).toBeNull();

    returnButton?.click();
    expect(host.dataset.mode).toBe("enhanced");
    expect(viewport?.hidden).toBe(false);
    expect(viewport?.style.display).toBe("");
    expect(host.style.width).toBe("");
    expect(host.style.height).toBe("");
    expect(document.querySelector('meta[name="viewport"]')).not.toBeNull();
    controller.dispose();
    expect(document.querySelector('meta[name="viewport"]')).toBeNull();
  });

  it("uses a blue-led UNIMET palette with orange accents without recreating its logo", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const style = document
      .getElementById(SHELL_HOST_ID)
      ?.shadowRoot?.querySelector("style")
      ?.textContent?.toLowerCase();

    expect(style).toContain("#003087");
    expect(style).toContain("#f68629");
    expect(style).toMatch(/\.sidebar\s*\{[^}]*background:\s*var\(--blue\)/);
    expect(style).toMatch(/\.brand-mark\s*\{[^}]*background:\s*var\(--accent\)/);
    expect(style).toContain(".viewport[hidden]");
    controller.dispose();
  });

  it("keeps consequential catalog items inert and exposes the supported read actions", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    const academicButton = shadow?.querySelector<HTMLButtonElement>("[data-view='academic']");

    academicButton?.click();

    const panel = shadow?.querySelector<HTMLElement>("[data-panel='academic']");
    expect(panel?.hidden).toBe(false);
    expect(panel?.querySelectorAll(".process-row")).toHaveLength(11);
    expect(
      Array.from(panel?.querySelectorAll<HTMLDetailsElement>("details.process-group") ?? []).every(
        (group) => !group.open,
      ),
    ).toBe(true);
    expect(panel?.querySelectorAll(".process-row-action")).toHaveLength(4);
    expect(panel?.textContent).toContain("Matrícula Pregrado");
    expect(panel?.textContent).toContain("Horario del Estudiante Completo");
    expect(panel?.textContent).toContain("Consultas y Solicitudes");
    expect(panel?.textContent).toContain("Cursos en Línea");
    expect(panel?.querySelectorAll(".process-mode")).toHaveLength(0);
    controller.dispose();
  });

  it("opens Oferta Académica and submits one explicit code search", async () => {
    const search = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(document, readyModel, { onSearchAcademicOffer: search });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    const form = shadow?.querySelector<HTMLFormElement>("[data-offer-search-form]");
    const input = form?.querySelector<HTMLInputElement>("input[name='course-code']");
    if (!form || !input) throw new Error("Synthetic offer form is missing.");
    input.value = "syn100";
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();

    expect(shadow?.querySelector<HTMLElement>("[data-panel='offer']")?.hidden).toBe(false);
    expect(search).toHaveBeenCalledOnce();
    expect(search).toHaveBeenCalledWith("SYN100");
    controller.dispose();
  });

  it("opens Turno de Inscripción and renders its read-only schedule", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-registration-window]")?.click();

    const panel = shadow?.querySelector<HTMLElement>("[data-panel='registration-window']");
    expect(panel?.hidden).toBe(false);
    expect(panel?.textContent).toContain("31.08.2099");
    expect(panel?.textContent).toContain("19:00:00");
    expect(panel?.textContent).toContain("01.09.2099");
    expect(panel?.textContent).toContain("24:00:00");
    expect(panel?.querySelector("form, input, select")).toBeNull();
    controller.dispose();
  });

  it("delegates one explicit navigation when Turno de Inscripción is unavailable", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, registrationWindow: { state: "unavailable" } },
      { onOpenRegistrationWindow: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-registration-window]")?.click();
    await Promise.resolve();

    expect(action).toHaveBeenCalledOnce();
    expect(shadow?.querySelector<HTMLElement>("[data-panel='registration-window']")?.hidden).toBe(false);
    controller.dispose();
  });

  it("opens the native subject selector from the academic-offer search", async () => {
    const openLookup = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(document, readyModel, {
      onOpenAcademicOfferLookup: openLookup,
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-offer-lookup]")?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(openLookup).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it("searches the selector explicitly and delegates an exact result choice", async () => {
    const searchLookup = vi.fn().mockResolvedValue("activated" as const);
    const selectLookup = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      {
        ...readyModel,
        academicOffer: {
          state: "initial",
          offerings: [],
          lookup: {
            state: "results",
            query: "FGE",
            options: [
              { index: 0, code: "SYN-FGE-01", name: "Electiva sintética de cultura" },
            ],
          },
        },
      },
      {
        onSearchAcademicOfferLookup: searchLookup,
        onSelectAcademicOfferLookup: selectLookup,
      },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    const form = shadow?.querySelector<HTMLFormElement>("[data-offer-lookup-form]");
    const input = form?.querySelector<HTMLInputElement>("input[name='lookup-query']");
    if (!form || !input) throw new Error("Synthetic offer lookup form is missing.");
    input.value = "psicología";
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();

    expect(searchLookup).toHaveBeenCalledWith("psicología");
    const option = shadow?.querySelector<HTMLButtonElement>("[data-offer-lookup-option]");
    option?.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(selectLookup).toHaveBeenCalledWith({
      index: 0,
      code: "SYN-FGE-01",
      name: "Electiva sintética de cultura",
    });
    controller.dispose();
  });

  it("smoothly reveals newly loaded sections after choosing a lookup result", async () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    window.requestAnimationFrame = (callback: FrameRequestCallback): number => {
      callback(0);
      return 1;
    };
    try {
      const selectLookup = vi.fn().mockResolvedValue("activated" as const);
      const controller = mountBetterSiriusShell(
        document,
        {
          ...readyModel,
          academicOffer: {
            state: "initial",
            offerings: [],
            lookup: {
              state: "results",
              query: "FGE",
              options: [{ index: 0, code: "SYN-FGE-01", name: "Electiva sintética" }],
            },
          },
        },
        { onSelectAcademicOfferLookup: selectLookup },
      );
      const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
      shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
      shadow?.querySelector<HTMLButtonElement>("[data-offer-lookup-option]")?.click();
      await Promise.resolve();
      await Promise.resolve();

      controller.update({
        ...readyModel,
        academicOffer: {
          state: "results",
          query: "SYN-FGE-01",
          offerings: [{ code: "SYN-FGE-01", name: "Electiva sintética", schedule: "Lu-08:00-10:00" }],
        },
      });

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
      controller.dispose();
    } finally {
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
      window.requestAnimationFrame = originalRequestAnimationFrame;
    }
  });

  it("clears the academic-offer navigation message after Sirius accepts the route", async () => {
    const open = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, academicOffer: { state: "unavailable", offerings: [] } },
      { onOpenAcademicOffer: open },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(open).toHaveBeenCalledOnce();
    expect(shadow?.querySelector<HTMLElement>("[data-offer-action-status]")?.hidden).toBe(true);
    controller.dispose();
  });

  it("renders offer sections as readable rows instead of a twelve-column table", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicOffer: {
        state: "results",
        query: "SYN100",
        offerings: [
          {
            code: "SYN100",
            name: "Materia sintética",
            credits: "4",
            period: "SYN-P1",
            blockDescription: "Sección 01",
            schedule: "LU 08:00–10:00",
            schedules: ["Lu-08:45-10:15", "Mi-10:30-12:00"],
            capacity: "24",
            modality: "Presencial",
          },
        ],
      },
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();

    const offerPanel = shadow?.querySelector<HTMLElement>("[data-panel='offer']");
    expect(offerPanel?.querySelectorAll(".offer-row")).toHaveLength(1);
    expect(offerPanel?.querySelector("table")).toBeNull();
    expect(offerPanel?.textContent).toContain("Lunes");
    expect(offerPanel?.textContent).toContain("08:45-10:15");
    expect(offerPanel?.textContent).toContain("Miércoles");
    expect(offerPanel?.textContent).toContain("10:30-12:00");
    expect(offerPanel?.textContent).toContain("Presencial");
    controller.dispose();
  });

  it("keeps exact-code sections below the code form and lookup matches below the selector", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicOffer: {
        state: "results",
        query: "SYN100",
        offerings: [{
          code: "SYN100",
          name: "Materia sintética",
          blockDescription: "Sección 01",
          schedule: "LU 08:00–10:00",
        }],
        lookup: {
          state: "results",
          query: "SYN",
          options: [{ index: 0, code: "SYN100", name: "Materia sintética" }],
        },
      },
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    const view = shadow?.querySelector<HTMLElement>("[data-offer-view]");
    const search = view?.querySelector("[data-offer-search-form]");
    const sections = view?.querySelector(".offer-result-heading");
    const lookup = view?.querySelector("[data-offer-lookup]");
    if (!search || !sections || !lookup) throw new Error("Synthetic offer regions are missing.");

    expect(search.compareDocumentPosition(sections) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sections.compareDocumentPosition(lookup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    controller.dispose();
  });

  it("shows exact-code progress inline without hiding an open selector", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicOffer: {
        state: "initial",
        offerings: [],
        query: "SYN100",
        pending: "searching",
        lookup: {
          state: "results",
          query: "SYN",
          options: [{ index: 0, code: "SYN100", name: "Materia sintética" }],
        },
      },
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-academic-offer]")?.click();
    const view = shadow?.querySelector<HTMLElement>("[data-offer-view]");

    expect(view?.querySelector("[data-offer-search-form]")).not.toBeNull();
    expect(view?.querySelector(".offer-loading.inline")?.textContent).toContain("Buscando SYN100");
    expect(view?.querySelector("[data-offer-lookup]")).not.toBeNull();
    controller.dispose();
  });

  it("opens Consulta de Calificaciones Período as its own read-only route", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, academicHistory: { state: "unavailable", courses: [] } },
      { onOpenPeriodGrades: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-period-grades]")?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(action).toHaveBeenCalledOnce();
    expect(shadow?.querySelector<HTMLElement>("[data-panel='history']")?.hidden).toBe(false);
    expect(shadow?.querySelector("[data-history-title]")?.textContent).toBe(
      "Consulta de Calificaciones Período",
    );
    expect(shadow?.querySelector<HTMLElement>("[data-history-action-status]")?.hidden).toBe(true);
    controller.dispose();
  });

  it("reuses an already readable grade application without activating Sirius again", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(document, readyModel, { onOpenPeriodGrades: action });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-period-grades]")?.click();
    await Promise.resolve();

    expect(action).not.toHaveBeenCalled();
    expect(shadow?.querySelector("[data-history-view]")?.textContent).toContain("SYN-204");
    expect(shadow?.querySelector<HTMLElement>("[data-history-action-status]")?.hidden).toBe(true);
    controller.dispose();
  });

  it.each([
    [{ state: "initial", courses: [] } as const, "Selecciona un programa académico"],
    [{ state: "initial", courses: [], pending: "opening" } as const, "Abriendo Consulta de Calificaciones Período"],
    [readyModel.academicHistory, "SYN-204"],
    [{ state: "empty", courses: [] } as const, "No hay materias en este período"],
    [{ state: "unknown", courses: [] } as const, "La pantalla no es reconocible"],
  ])("renders the period-grade route safely for %#", async (academicHistory, expectedText) => {
    const controller = mountBetterSiriusShell(document, { ...readyModel, academicHistory });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='academic']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-period-grades]")?.click();

    expect(shadow?.querySelector("[data-history-title]")?.textContent).toBe(
      "Consulta de Calificaciones Período",
    );
    await vi.waitFor(() => expect(shadow?.querySelector("[data-history-view]")?.textContent).toContain(expectedText));
    controller.dispose();
  });

  it("opens only the academic group selected from the navigation tree", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-academic-focus='requests']")?.click();

    const groups = Array.from(
      shadow?.querySelectorAll<HTMLDetailsElement>("details.process-group") ?? [],
    );
    expect(groups.find((group) => group.dataset.academicGroup === "requests")?.open).toBe(true);
    expect(
      groups
        .filter((group) => group.dataset.academicGroup !== "requests")
        .every((group) => !group.open),
    ).toBe(true);
    controller.dispose();
  });

  it("clears opening progress when grades arrive before navigation returns", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, academicHistory: { state: "unavailable", courses: [] } },
      { onOpenHistoricalGrades: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-panel='history'] [data-open-history]")?.click();
    const view = shadow?.querySelector("[data-history-view]");
    expect(view?.querySelector("[role='status']")?.textContent).toContain("Abriendo Consulta Calificaciones Históricas");
    controller.update(readyModel);
    await Promise.resolve();
    await Promise.resolve();

    expect(action).toHaveBeenCalledOnce();
    expect(view?.textContent).toContain("Materia sintética");
    expect(view?.querySelector("[role='status']")).toBeNull();
    expect(shadow?.querySelector<HTMLElement>("[data-history-action-status]")?.hidden).toBe(true);
    controller.dispose();
  });

  it("delegates an explicit visible program choice", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      {
        ...readyModel,
        academicHistory: {
          state: "initial",
          courses: [],
          programs: [{ index: 1, label: "Programa sintético" }],
        },
      },
      { onSelectHistoricalProgram: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const program = shadow?.querySelector<HTMLButtonElement>("[data-history-program]");
    program?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(action).toHaveBeenCalledWith({ index: 1, label: "Programa sintético" });
    expect(program?.textContent).toContain("Cargando historial");
    controller.dispose();
  });

  it("keeps a stable loading surface while Sirius replaces the program frame", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicHistory: {
        state: "initial",
        courses: [],
        programs: [{ index: 1, label: "Programa sintético" }],
        pending: "program",
      },
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const panel = shadow?.querySelector<HTMLElement>("[data-panel='history']");

    expect(panel?.textContent).toContain("Cargando calificaciones");
    expect(panel?.querySelector("[data-history-program], [data-discover-programs]")).toBeNull();
    expect(panel?.querySelectorAll(".history-skeleton span")).toHaveLength(3);
    controller.dispose();
  });

  it("discovers programs through the delegated Web Dynpro controller", async () => {
    const discover = vi.fn().mockResolvedValue([{ index: 7, label: "Programa visible" }]);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, academicHistory: { state: "initial", courses: [] } },
      { onDiscoverHistoricalPrograms: discover },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-discover-programs]")?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(discover).toHaveBeenCalledOnce();
    expect(shadow?.querySelector("[data-history-program='7']")?.textContent).toContain("Programa visible");
    controller.dispose();
  });

  it("exposes withdrawn courses as a real filter beside the program choices", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      {
        ...readyModel,
        academicHistory: {
          state: "initial",
          courses: [],
          programs: [{ index: 7, label: "Programa visible" }],
        },
      },
      { onSetHistoricalWithdrawn: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const checkbox = shadow?.querySelector<HTMLInputElement>("[data-history-withdrawn]");
    checkbox?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(action).toHaveBeenCalledWith(true);
    expect(checkbox?.checked).toBe(true);
    expect(checkbox?.disabled).toBe(false);
    controller.dispose();
  });

  it("keeps program discovery retryable when no compatible popup appears", async () => {
    const discover = vi.fn().mockResolvedValue([]);
    const controller = mountBetterSiriusShell(
      document,
      { ...readyModel, academicHistory: { state: "initial", courses: [] } },
      { onDiscoverHistoricalPrograms: discover },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const button = shadow?.querySelector<HTMLButtonElement>("[data-discover-programs]");
    button?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(button?.disabled).toBe(false);
    expect(button?.textContent).toContain("Intentar de nuevo");
    controller.dispose();
  });

  it("renders normalized academic-history results as a responsive read view", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;

    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const panel = shadow?.querySelector<HTMLElement>("[data-panel='history']");

    expect(panel?.hidden).toBe(false);
    expect(panel?.textContent).toContain("SYN-204");
    expect(panel?.textContent).toContain("Materia sintética");
    expect(panel?.querySelector("[data-history-count]")?.textContent).toBe("01");
    expect(panel?.querySelector("form, input, select")).toBeNull();
    controller.dispose();
  });

  it("renders the academic period picker and delegates one explicit change", async () => {
    const action = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      {
        ...readyModel,
        academicHistory: {
          ...readyModel.academicHistory,
          periods: [
            { index: 1, code: "SYN-NEW", academicYear: "2100", label: "Periodo reciente", active: true },
            { index: 2, code: "SYN-OLD", academicYear: "2099", label: "Periodo anterior", active: false },
          ],
        },
      },
      { onSelectHistoricalPeriod: action },
    );
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const trigger = shadow?.querySelector<HTMLButtonElement>("[data-period-trigger]");
    const option = shadow?.querySelectorAll<HTMLButtonElement>("[data-history-period]")[1];
    if (!trigger || !option) throw new Error("Synthetic period picker was not rendered.");
    trigger.click();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    option.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(action).toHaveBeenCalledWith({
      index: 2,
      code: "SYN-OLD",
      academicYear: "2099",
      label: "Periodo anterior",
      active: true,
    });
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(shadow?.querySelector("[data-period-status]")?.textContent).toContain("Cargando");
    controller.dispose();
  });

  it("renders reported statistics for an empty period and refreshes them with the period", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicHistory: {
        state: "empty",
        courses: [],
        statistics: { approvedCredits: "0", cumulativeIndex: "14,25" },
        periods: [
          { index: 1, code: "SYN-EMPTY", academicYear: "2099", label: "Periodo vacío", active: true },
          { index: 2, code: "SYN-FULL", academicYear: "2098", label: "Periodo con materias", active: false },
        ],
      },
    });
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-view='history']")?.click();
    const panel = shadow?.querySelector<HTMLElement>("[data-panel='history']");

    expect(panel?.querySelector("[data-history-period]")).not.toBeNull();
    expect(panel?.querySelector("[data-history-count]")?.textContent).toBe("00");
    expect(panel?.textContent).toContain("No hay materias en este período");
    expect(panel?.querySelector("[data-open-history], [data-discover-programs]")).toBeNull();
    const statistics = () => Array.from(panel?.querySelectorAll(".history-statistics dd") ?? [])
      .map((value) => value.textContent);
    expect(statistics()).toEqual(["0", "—", "—", "—", "14,25"]);
    controller.update({
      ...readyModel,
      academicHistory: { ...readyModel.academicHistory, pending: "period" },
    });
    expect(statistics()).toEqual([]);
    controller.update({
      ...readyModel,
      academicHistory: {
        ...readyModel.academicHistory,
        statistics: { approvedCredits: "3", attemptedCredits: "4", points: "48", termIndex: "12,00", cumulativeIndex: "15,50" },
      },
    });
    expect(statistics()).toEqual(["3", "4", "48", "12,00", "15,50"]);
    expect(panel?.querySelector(".history-table-wrap + .history-statistics")).not.toBeNull();
    controller.dispose();
  });

  it("escapes academic values before rendering them", () => {
    const controller = mountBetterSiriusShell(document, {
      ...readyModel,
      academicHistory: {
        state: "results",
        courses: [{ code: "SYN-X", name: '<img src=x onerror="alert(1)">' }],
      },
    });
    const history = document.getElementById(SHELL_HOST_ID)?.shadowRoot?.querySelector("[data-history-view]");

    expect(history?.querySelector("img")).toBeNull();
    expect(history?.textContent).toContain('<img src=x onerror="alert(1)">');
    controller.dispose();
  });

  it("renders the discount statement by default and switches both ways inside BetterSirius", async () => {
    const openProntoPago = vi.fn().mockResolvedValue("activated" as const);
    const openWebPayments = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      readyModel,
      { onOpenProntoPago: openProntoPago, onOpenWebPayments: openWebPayments },
    );
    const host = document.getElementById(SHELL_HOST_ID) as HTMLElement;
    const shadow = host.shadowRoot!;
    const shortcut = shadow.querySelector<HTMLButtonElement>("[data-panel='home'] [data-open-pronto-pago]")!;
    const switchButton = shadow.querySelector<HTMLButtonElement>("[data-panel='payments'] .payment-switch[data-open-web-payments]")!;
    const statement = shadow.querySelector<HTMLElement>("[data-pronto-pago-view]")!;
    shortcut.click();
    controller.update({ ...readyModel, prontoPago: { state: "opening" } });
    expect(statement.textContent).toContain("Cargando el estado de cuenta");
    controller.update({ ...readyModel, prontoPago: {
      state: "results",
      lines: [{ date: "01/01/2099", concept: '<img src="synthetic"> Descuento', amountUsd: "$ -10,00", discount: true }],
      exchangeRate: "40,00 Bs.",
      totalUsd: "$ 90,00",
      totalBs: "Bs. 3.600,00",
    } });
    await vi.waitFor(() => expect(switchButton.disabled).toBe(false));

    expect(openProntoPago).toHaveBeenCalledOnce();
    expect(openWebPayments).not.toHaveBeenCalled();
    expect(host.dataset.mode).toBe("enhanced");
    expect(statement.querySelector(".discount-row")?.textContent).toContain('<img src="synthetic"> Descuento');
    expect(statement.querySelector("img")).toBeNull();
    expect(statement.textContent).toContain("Bs. 3.600,00");
    expect(switchButton.hidden).toBe(false);
    switchButton.click();

    expect(openWebPayments).toHaveBeenCalledOnce();
    expect(host.dataset.mode).toBe("enhanced");
    expect(switchButton.hidden).toBe(true);
    expect(shadow.querySelector("[data-payments-title]")?.textContent).toBe("Web de Pagos");
    const back = shadow.querySelector<HTMLButtonElement>("[data-panel='payments'] .payment-switch[data-open-pronto-pago]")!;
    await vi.waitFor(() => expect(back.disabled).toBe(false));
    back.click();
    expect(host.dataset.mode).toBe("enhanced");
    expect(statement.hidden).toBe(false);
    expect(openProntoPago).toHaveBeenCalledTimes(2);
    controller.dispose();
  });

  it("keeps Web de Pagos available when the default Sirius entry is missing", async () => {
    const openProntoPago = vi.fn().mockResolvedValue("not-found" as const);
    const controller = mountBetterSiriusShell(document, readyModel, { onOpenProntoPago: openProntoPago });
    const host = document.getElementById(SHELL_HOST_ID) as HTMLElement;
    const shadow = host.shadowRoot!;
    shadow.querySelector<HTMLButtonElement>(".navigation [data-route='payments']")!.click();

    const status = shadow.querySelector<HTMLElement>("[data-payments-action-status]")!;
    await vi.waitFor(() => expect(status.textContent).toContain("No se pudo abrir Descuento por Pronto Pago"));
    expect(host.dataset.mode).toBe("enhanced");
    const switchButton = shadow.querySelector<HTMLButtonElement>("[data-panel='payments'] [data-open-web-payments]")!;
    expect(switchButton.hidden).toBe(false);
    switchButton.click();
    expect(shadow.querySelector<HTMLElement>("[data-payments-view]")?.hidden).toBe(false);
    controller.dispose();
  });

  it("renders the financial summary as a read-only responsive view", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const shadow = document.getElementById(SHELL_HOST_ID)?.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-web-payments]")?.click();
    const panel = shadow?.querySelector<HTMLElement>("[data-panel='payments']");

    expect(panel?.textContent).toContain("Saldo total a la fecha");
    expect(panel?.textContent).toContain("125,00");
    expect(panel?.textContent).toContain("Pago en Zelle");
    expect(panel?.textContent).toContain("Total dólares");
    expect(panel?.textContent).toContain("Deuda en bolívares (BCV)");
    expect(panel?.textContent).toContain("2 mensajes");
    expect(panel?.querySelector("form, input, select")).toBeNull();
    controller.dispose();
  });

  it("opens the native message list and reveals the untouched Sirius UI", async () => {
    const openMessages = vi.fn().mockResolvedValue("activated" as const);
    const controller = mountBetterSiriusShell(
      document,
      readyModel,
      { onOpenWebPaymentMessages: openMessages },
    );
    const host = document.getElementById(SHELL_HOST_ID) as HTMLElement;
    const shadow = host.shadowRoot;
    shadow?.querySelector<HTMLButtonElement>("[data-open-web-payments]")?.click();
    shadow?.querySelector<HTMLButtonElement>("[data-open-payment-messages]")?.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(openMessages).toHaveBeenCalledOnce();
    expect(host.dataset.mode).toBe("original");
    controller.dispose();
  });

  it("keeps payments in the three-item mobile navigation", () => {
    const controller = mountBetterSiriusShell(document, readyModel);
    const style = document.getElementById(SHELL_HOST_ID)?.shadowRoot?.querySelector("style")?.textContent;
    expect(style).toContain(".navigation { grid-template-columns: repeat(3, 1fr)");
    expect(style).toContain(".payments-summary { grid-template-columns: 1fr");
    controller.dispose();
  });

  it("renders explicit failure states without retry controls", () => {
    const controller = mountBetterSiriusShell(document, {
      portalState: "sap-error",
      applications: [],
      academicProcesses: academicProcessCatalog(),
      academicHistory: { state: "unavailable", courses: [] },
      academicOffer: { state: "unavailable", offerings: [] },
      registrationWindow: { state: "unavailable" },
      prontoPago: { state: "unavailable" },
      webPayments: { state: "unavailable" },
    });
    const text = document.getElementById(SHELL_HOST_ID)?.shadowRoot?.textContent ?? "";

    expect(text).toContain("intentará reabrirla una vez");
    expect(text).not.toContain("Reintentar");
    controller.dispose();
  });
});

describe("route restoration", () => {
  const closedModel: ShellModel = {
    ...readyModel,
    academicHistory: { state: "unavailable", courses: [] },
    registrationWindow: { state: "unavailable" },
  };

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports each route the user opens", () => {
    const onRouteChange = vi.fn();
    const controller = mountBetterSiriusShell(document, readyModel, { onRouteChange });
    const shadow = document.getElementById(SHELL_HOST_ID)!.shadowRoot!;

    shadow.querySelector<HTMLButtonElement>("[data-academic-focus='requests']")!.click();
    shadow.querySelector<HTMLButtonElement>("[data-open-period-grades]")!.click();
    shadow.querySelector<HTMLButtonElement>("[data-panel='home'] [data-view='history']")!.click();
    shadow.querySelector<HTMLButtonElement>(".navigation [data-route='home']")!.click();

    expect(onRouteChange.mock.calls.map(([route]) => route)).toEqual([
      "requests",
      "period-grades",
      "historical-grades",
      "home",
    ]);
    controller.dispose();
  });

  it("reopens the saved grade route in Sirius after a reload", async () => {
    const onOpenPeriodGrades = vi.fn().mockResolvedValue("activated" as const);
    const onRouteChange = vi.fn();
    const controller = mountBetterSiriusShell(document, closedModel, { onOpenPeriodGrades, onRouteChange });
    const shadow = document.getElementById(SHELL_HOST_ID)!.shadowRoot!;

    controller.restore("period-grades");

    expect(shadow.querySelector<HTMLElement>("[data-panel='history']")!.hidden).toBe(false);
    expect(shadow.querySelector("[data-history-title]")!.textContent).toBe("Consulta de Calificaciones Período");
    await vi.waitFor(() => expect(onOpenPeriodGrades).toHaveBeenCalledOnce());
    expect(onRouteChange).toHaveBeenCalledWith("period-grades");
    controller.dispose();
  });

  it("waits for the Sirius menu while restoring a route", async () => {
    vi.useFakeTimers();
    const onOpenRegistrationWindow = vi.fn()
      .mockResolvedValueOnce("not-found" as const)
      .mockResolvedValueOnce("activated" as const);
    const controller = mountBetterSiriusShell(document, closedModel, { onOpenRegistrationWindow });

    controller.restore("registration-window");
    await vi.advanceTimersByTimeAsync(1_500);

    expect(onOpenRegistrationWindow).toHaveBeenCalledTimes(2);
    controller.dispose();
  });

  it("stops restoring when the user leaves the saved route", async () => {
    vi.useFakeTimers();
    const onOpenHistoricalGrades = vi.fn().mockResolvedValue("not-found" as const);
    const controller = mountBetterSiriusShell(document, closedModel, { onOpenHistoricalGrades });
    const shadow = document.getElementById(SHELL_HOST_ID)!.shadowRoot!;

    controller.restore("historical-grades");
    await vi.advanceTimersByTimeAsync(0);
    shadow.querySelector<HTMLButtonElement>(".navigation [data-route='home']")!.click();
    await vi.advanceTimersByTimeAsync(10_000);

    expect(onOpenHistoricalGrades).toHaveBeenCalledOnce();
    controller.dispose();
  });

  it("shows the loading state instead of the closed state while reaching Sirius", async () => {
    vi.useFakeTimers();
    const onOpenPeriodGrades = vi.fn()
      .mockResolvedValueOnce("not-found" as const)
      .mockResolvedValueOnce("not-found" as const);
    const controller = mountBetterSiriusShell(document, closedModel, { onOpenPeriodGrades });
    const view = document.getElementById(SHELL_HOST_ID)!.shadowRoot!.querySelector("[data-history-view]")!;

    controller.restore("period-grades");
    expect(view.textContent).toContain("Abriendo Consulta de Calificaciones Período");
    controller.update({ ...closedModel });
    expect(view.textContent).toContain("Abriendo Consulta de Calificaciones Período");
    expect(view.textContent).not.toContain("El historial no está abierto");

    onOpenPeriodGrades.mockResolvedValue("not-found");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(view.textContent).toContain("El historial no está abierto");
    controller.dispose();
  });

  it("does not activate Sirius when restoring the home route", () => {
    const onOpenHistoricalGrades = vi.fn();
    const onRouteChange = vi.fn();
    const controller = mountBetterSiriusShell(document, closedModel, { onOpenHistoricalGrades, onRouteChange });

    controller.restore("home");

    expect(onOpenHistoricalGrades).not.toHaveBeenCalled();
    expect(onRouteChange).not.toHaveBeenCalled();
    controller.dispose();
  });
});
