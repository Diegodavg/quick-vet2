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
  ["como-funciona.html", "como-funciona/index.html"],
  ["precos.html", "precos/index.html"],
  ["seguranca-clinica.html", "seguranca-clinica/index.html"],
  ["entrar.html", "entrar/index.html"],
  ["dashboard.html", "dashboard/index.html"],
  ["billing.html", "billing/index.html"],
  ["sales.html", "sales/index.html"],
  ["onboarding.html", "onboarding/index.html"],
  ["admin.html", "admin/index.html"],
  ["whatsapp.html", "whatsapp/index.html"],
  [join("whatsapp", "simulator.html"), "whatsapp/simulator/index.html"],
  ["security.html", "security/index.html"],
  ["assinar.html", "assinar/index.html"],
  [join("assinar", "starter.html"), "assinar/starter/index.html"],
  [join("assinar", "pro.html"), "assinar/pro/index.html"],
  [join("app", "dashboard.html"), "app/dashboard/index.html"],
  [join("app", "whatsapp.html"), "app/whatsapp/index.html"],
  [join("app", "billing.html"), "app/billing/index.html"],
  [join("app", "onboarding.html"), "app/onboarding/index.html"],
  [join("interno", "comercial.html"), "interno/comercial/index.html"],
  [join("interno", "admin.html"), "interno/admin/index.html"],
  [join("interno", "seguranca.html"), "interno/seguranca/index.html"],
  [join("laboratorio", "whatsapp.html"), "laboratorio/whatsapp/index.html"],
];

const managedRouteRoots = [
  "admin",
  "app",
  "billing",
  "como-funciona",
  "dashboard",
  "entrar",
  "interno",
  "laboratorio",
  "onboarding",
  "precos",
  "sales",
  "security",
  "seguranca-clinica",
  "whatsapp",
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

for (const routeRoot of managedRouteRoots) {
  const routePath = join(publicDir, routeRoot);
  assertInside(routePath, publicDir);
  rmSync(routePath, { recursive: true, force: true });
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
