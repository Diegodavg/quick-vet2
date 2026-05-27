import { handleBillingPrecheckoutRequest } from "../../src/modules/billing/precheckout-runtime.js";

type NetlifyGlobal = typeof globalThis & {
  readonly Netlify?: {
    readonly env?: {
      readonly get?: (key: string) => string | undefined;
    };
  };
};

export default async function billingPrecheckout(request: Request) {
  return handleBillingPrecheckoutRequest(request, readRuntimeEnv);
}

export const config = {
  path: "/api/billing/precheckout",
  method: ["GET", "POST"],
};

function readRuntimeEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as NetlifyGlobal).Netlify?.env?.get?.(key)?.trim();
  const processEnv = process.env[key]?.trim();

  return netlifyEnv || processEnv;
}
