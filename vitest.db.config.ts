import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Pruebas de integración contra una base Supabase real (local o de CI).
// Requieren: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY y SUPABASE_JWT_SECRET.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/db/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Las pruebas comparten una sola base: se ejecutan en serie.
    fileParallelism: false,
  },
});
