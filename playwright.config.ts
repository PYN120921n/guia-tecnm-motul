import { defineConfig, devices } from "@playwright/test";

const puerto = Number(process.env.E2E_PUERTO ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${puerto}`,
    // El navegador de prueba habla español de México (la detección de idioma respeta Accept-Language).
    locale: "es-MX",
    timezoneId: "America/Merida",
    trace: "retain-on-failure",
    // Opcional: usar un Chromium ya instalado (entornos sin acceso a la descarga de Playwright).
    launchOptions: process.env.E2E_CHROMIUM_PATH ? { executablePath: process.env.E2E_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
    // Los kioscos son pantallas táctiles grandes; la web pública se usa en celular.
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next start -p ${puerto}`,
    url: `http://127.0.0.1:${puerto}/api/salud`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
