// Tidebound Ledger — entry builder.
// Copies game/ and screenshots/ into the output directory (sorted, byte-for-byte,
// no timestamps) and writes dossier.json via the vendored buildDossier.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTreeSorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort();
  for (const name of names) {
    cpSync(join(from, name), join(to, name), { recursive: true });
  }
}

mkdirSync(outputDir, { recursive: true });
for (const part of ["game", "screenshots"]) {
  rmSync(join(outputDir, part), { recursive: true, force: true });
  copyTreeSorted(join(entryDir, part), join(outputDir, part));
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`Tidebound Ledger: game + screenshots copied to ${outputDir}, dossier.json ${dossier.length} bytes`);
