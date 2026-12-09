import { createFileRoute } from "@tanstack/react-router";
import fs from "node:fs";
import path from "node:path";

function getConfigFilePath(): string {
  return path.resolve(process.cwd(), "public", "site-config.json");
}

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
  "Content-Type": "application/json; charset=utf-8",
};

export const Route = createFileRoute("/api/site-config")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const filePath = getConfigFilePath();
          if (fs.existsSync(filePath)) {
            const raw = fs.readFileSync(filePath, "utf-8");
            const data = JSON.parse(raw);
            return Response.json(data, { headers: NO_STORE_HEADERS });
          }
        } catch (err: any) {
          console.warn("[api.site-config GET error]:", err);
        }

        return Response.json({ ok: false, error: "Config not found" }, { status: 404, headers: NO_STORE_HEADERS });
      },

      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as any;
          if (!body || !body.products || !Array.isArray(body.products)) {
            return Response.json({ ok: false, error: "Invalid config payload" }, { status: 400 });
          }

          const filePath = getConfigFilePath();
          fs.writeFileSync(filePath, JSON.stringify(body, null, 2), "utf-8");

          return Response.json(
            {
              ok: true,
              updatedAt: body.updatedAt || new Date().toISOString(),
              message: "Config saved successfully on server disk",
            },
            { headers: NO_STORE_HEADERS },
          );
        } catch (err: any) {
          console.error("[api.site-config POST error]:", err);
          return Response.json({ ok: false, error: err?.message || String(err) }, { status: 500 });
        }
      },
    },
  },
});
