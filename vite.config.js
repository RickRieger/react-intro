import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // relative paths, so the built page works at rickrieger.github.io/react-intro/
  base: "./",
  // port 3000, as with Create React App (todo-backend uses 3001)
  server: { port: 3000 },
  preview: { port: 3000 },
  // Vitest: run the tests in jsdom, a browser-like page inside Node
  test: { environment: "jsdom" },
});
