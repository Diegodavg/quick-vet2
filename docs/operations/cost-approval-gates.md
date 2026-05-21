# Cost Approval Gates

COST_APPROVAL_GATES_V1

Date: 2026-05-21

## Rule

The user authorized broad execution, with one explicit boundary: ask before
cost. In this project, cost and production risk are handled together because
some no-charge actions can still create legal, clinical, privacy, deliverability
or account risk.

## Ask Before Cost

Ask before cost when an action may:

- start a paid API call;
- activate a paid provider plan;
- create billable cloud infrastructure;
- buy or connect a domain;
- activate WhatsApp phone number traffic;
- enable Mercado Pago production processing;
- create paid AI usage;
- deploy a public production service;
- upload real clinical files to a paid storage or processing provider.

Marker: ask before cost.

## Ask Before Production

Ask before production when an action may:

- expose the app to real users;
- process real tutor, animal, clinical, payment or identity data;
- send or receive real WhatsApp messages;
- accept real payment events;
- run live clinical AI responses;
- publish legal, clinical, billing or privacy claims;
- modify production DNS, secrets, database, storage or deploy settings.

Marker: ask before production.

## Ask Before Credential Entry

Ask before credential entry when an action needs:

- WhatsApp Business Platform token;
- Meta app secret;
- Mercado Pago access token;
- OpenAI key;
- database connection string;
- storage access key;
- auth provider secret;
- deploy provider token;
- DNS registrar access.

Secrets must go into a secret manager, encrypted connector, deployment
environment, or ignored local env file. There must be no secrets in repository.

Marker: ask before credential entry.

## Clinical And Legal Stop Points

Ask before:

- enabling live clinical AI;
- enabling RAG over real clinical documents;
- allowing user uploads in production;
- publishing production disclaimers as legally approved;
- presenting medication, dosage, diagnosis or triage workflows as clinically
  approved;
- relaxing emergency referral, diagnosis, prescribing, profile or LGPD
  safeguards.

There is no live clinical AI without approval.

## No-Ask Local Work

The assistant may continue without asking for:

- local code scaffolding;
- local tests;
- static checks;
- fake providers;
- docs;
- specs;
- env variable names without values;
- no-cost local browser testing;
- commits to the local repository;
- provider handoff checklists;
- safety and compliance guardrails.

## Commit Note

Every commit that approaches an external boundary should state whether it is:

- no-cost local only;
- blocked until credentials;
- blocked until cost approval;
- blocked until production approval;
- blocked until clinical/legal approval.
