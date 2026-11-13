import { defineConfig } from "vitest/config";

// Testes de ponta a ponta: exigem o servidor local rodando (npm run dev)
// ou a variável E2E_BASE_URL apontando para um ambiente de teste.
export default defineConfig({
  test: {
    include: ["tests/e2e/**/*.test.ts"],
    environment: "node",
    testTimeout: 180_000,
    hookTimeout: 60_000,
  },
});
