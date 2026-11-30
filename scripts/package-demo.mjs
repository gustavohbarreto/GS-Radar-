import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";

const temporary = await mkdtemp(join(tmpdir(), "gs-radar-demo-"));
try {
  await build({
    mode: "preview",
    base: "./",
    logLevel: "warn",
    build: {
      outDir: temporary,
      emptyOutDir: false,
      modulePreload: false,
      assetsInlineLimit: Infinity,
      cssCodeSplit: false,
      // O pacote de demonstração precisa funcionar como um arquivo único.
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
          format: "iife",
          name: "GsRadarDemo",
        },
      },
    },
  });

  const html = await readFile(join(temporary, "index.html"), "utf8");
  const script = html.match(
    /<script[^>]+src="(\.\/assets\/[^"/]+\.js)"[^>]*><\/script>/,
  );
  const style = html.match(/<link[^>]+href="(\.\/assets\/[^"/]+\.css)"[^>]*>/);
  if (!script || !style)
    throw new Error("A compilação não gerou o HTML esperado.");

  let code = await readFile(join(temporary, script[1]), "utf8");
  const css = await readFile(join(temporary, style[1]), "utf8");
  for (const file of [
    "radar.svg",
    "dog.webp",
    "fit-older.webp",
    "fit-newer.webp",
    "favoritos-jade.webp",
  ]) {
    const mime = file.endsWith(".svg") ? "image/svg+xml" : "image/webp";
    const contents = await readFile(join(temporary, "assets", file));
    code = code.replaceAll(
      `./assets/${file}`,
      `data:${mime};base64,${contents.toString("base64")}`,
    );
  }
  // Alguns visualizadores injetam uma tag base. As rotas por hash pertencem ao documento atual.
  const safeScript = code.replace(/<(?=\/?script\b)/gi, "\\x3c");
  const run = `document.querySelector('base')?.remove();\n${safeScript}`;
  const packed = html
    .replace(
      /^\s*<link[^>]+href="\.\/(?:manifest\.webmanifest|assets\/radar[^"/]+)"[^>]*>/gm,
      "",
    )
    .replace(script[0], '<meta name="robots" content="noindex">')
    .replace(style[0], () => `<style>${css}</style>`)
    .replace("</body>", () => `<script>${run}</script></body>`);

  await mkdir("dist-demo", { recursive: true });
  await writeFile("dist-demo/gs-radar.html", packed);
  console.log(
    `Demonstração em dist-demo/gs-radar.html (${Buffer.byteLength(packed)} bytes).`,
  );
} finally {
  await rm(temporary, { recursive: true, force: true });
}
