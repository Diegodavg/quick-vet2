#!/usr/bin/env node

const MERCADO_PAGO_PREAPPROVAL_PLAN_URL = "https://api.mercadopago.com/preapproval_plan";
const DEFAULT_BACK_URL = "https://quick-vet-2.netlify.app/app/billing";

const plans = [
  {
    code: "starter_monthly",
    name: "Starter",
    amount: 39.9,
    reason: "QuickVet Pro Starter - assinatura mensal",
  },
  {
    code: "pro_monthly",
    name: "Pro",
    amount: 59.9,
    reason: "QuickVet Pro - assinatura mensal",
  },
];

const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN || process.env.MP_ACCESS_TOKEN;
const backUrl = process.env.MERCADO_PAGO_BACK_URL || DEFAULT_BACK_URL;
const confirmed = process.argv.includes("--confirm");

if (!confirmed) {
  console.error("Use --confirm para criar planos reais no Mercado Pago.");
  process.exit(2);
}

if (!accessToken) {
  console.error("MERCADO_PAGO_ACCESS_TOKEN nao configurado. Nenhum plano foi criado.");
  process.exit(2);
}

for (const plan of plans) {
  const payload = {
    reason: plan.reason,
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: plan.amount,
      currency_id: "BRL",
    },
    back_url: backUrl,
  };

  const response = await fetch(MERCADO_PAGO_PREAPPROVAL_PLAN_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();
  let responseBody;

  try {
    responseBody = JSON.parse(responseText);
  } catch {
    responseBody = { message: "non_json_response" };
  }

  if (!response.ok) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          code: plan.code,
          name: plan.name,
          status: response.status,
          error: responseBody.message || responseBody.error || "mercado_pago_plan_creation_failed",
        },
        null,
        2,
      ),
    );
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        code: plan.code,
        name: plan.name,
        amount: plan.amount,
        planId: responseBody.id,
        initPoint: responseBody.init_point || responseBody.initPoint || null,
      },
      null,
      2,
    ),
  );
}
