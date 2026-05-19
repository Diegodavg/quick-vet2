import { existsSync, readFileSync } from "node:fs";

const requiredPaths = [
  "AGENTS.md",
  "README.md",
  "package.json",
  "tsconfig.json",
  "next.config.mjs",
  "src/app/page.tsx",
  "src/app/dashboard/page.tsx",
  "src/app/onboarding/page.tsx",
  "src/modules/core/types.ts",
  "docs/operations/task-threads.md",
  "docs/operations/execution-log.md",
  "docs/architecture/threat-model.md",
  "tests/clinical-safety/safety-cases.md",
];

const forbiddenRuntimeMarkers = [
  "MERCADO_PAGO_ACCESS_TOKEN=\"",
  "sk-proj-",
  "whatsapp_access_token",
  "OPENAI_API_KEY=\"sk-",
];

const missing = requiredPaths.filter((path) => !existsSync(path));

if (missing.length > 0) {
  console.error("Missing required foundation files:");
  for (const path of missing) {
    console.error(`- ${path}`);
  }
  process.exit(1);
}

JSON.parse(readFileSync("package.json", "utf8"));
JSON.parse(readFileSync("tsconfig.json", "utf8"));

const filesToScan = [
  "package.json",
  ".env.example",
  "README.md",
  "AGENTS.md",
  "docs/operations/task-threads.md",
];

const hits = [];

for (const file of filesToScan) {
  if (!existsSync(file)) {
    continue;
  }

  const content = readFileSync(file, "utf8");

  for (const marker of forbiddenRuntimeMarkers) {
    if (content.includes(marker)) {
      hits.push(`${file}: ${marker}`);
    }
  }
}

if (hits.length > 0) {
  console.error("Potential secret/runtime integration marker found:");
  for (const hit of hits) {
    console.error(`- ${hit}`);
  }
  process.exit(1);
}

console.log("Foundation check passed.");
