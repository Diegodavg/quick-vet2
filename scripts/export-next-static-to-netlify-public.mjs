import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nextAppDir = join(rootDir, ".next", "server", "app");
const nextStaticDir = join(rootDir, ".next", "static");
const publicDir = join(rootDir, "netlify-public");
const publicNextDir = join(publicDir, "_next");

const routeExports = [
  ["index.html", "index.html"],
  ["admin.html", "admin/index.html"],
  ["billing.html", "billing/index.html"],
  ["dashboard.html", "dashboard/index.html"],
  ["onboarding.html", "onboarding/index.html"],
  ["sales.html", "sales/index.html"],
  ["security.html", "security/index.html"],
  ["whatsapp.html", "whatsapp/index.html"],
  [join("whatsapp", "simulator.html"), "whatsapp/simulator/index.html"],
];

if (!existsSync(nextAppDir)) {
  throw new Error(`Missing Next app build directory: ${nextAppDir}`);
}

if (!existsSync(nextStaticDir)) {
  throw new Error(`Missing Next static build directory: ${nextStaticDir}`);
}

if (!existsSync(publicDir)) {
  throw new Error(`Missing Netlify public directory: ${publicDir}`);
}

for (const [sourceRoute, targetRoute] of routeExports) {
  const sourcePath = join(nextAppDir, sourceRoute);
  const targetPath = join(publicDir, targetRoute);

  if (!existsSync(sourcePath)) {
    throw new Error(`Missing static route build output: ${sourcePath}`);
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  cpSync(sourcePath, targetPath);
}

assertInside(publicNextDir, publicDir);
rmSync(publicNextDir, { recursive: true, force: true });
mkdirSync(publicNextDir, { recursive: true });
cpSync(nextStaticDir, join(publicNextDir, "static"), { recursive: true });

console.log(`Exported ${routeExports.length} Next static app routes to netlify-public.`);

function assertInside(targetPath, parentPath) {
  const target = resolve(targetPath);
  const parent = resolve(parentPath);
  const relativeTarget = relative(parent, target);

  if (relativeTarget.startsWith("..") || relativeTarget === "" || relativeTarget.includes(":")) {
    throw new Error(`Refusing to write outside ${parent}: ${target}`);
  }
}
