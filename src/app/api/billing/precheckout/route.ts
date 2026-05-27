import { handleBillingPrecheckoutRequest } from "../../../../modules/billing/precheckout-runtime.js";

export async function POST(request: Request) {
  return handleBillingPrecheckoutRequest(request, readRuntimeEnv);
}

export async function GET(request: Request) {
  return handleBillingPrecheckoutRequest(request, readRuntimeEnv);
}

function readRuntimeEnv(key: string): string | undefined {
  return process.env[key]?.trim();
}
