import { defineConfig } from "@neon/config/v1";

// Servicios del proyecto Hauzeur Parqués (quiet-water-28992677).
// `neon.ts` es la fuente de verdad de los servicios de Neon para esta app.
export default defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  dataApi: true,
  buckets: {
    uploads: { access: "private" },
  },
});
