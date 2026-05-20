# Salt Readiness For Tenant-Scoped Hashes

Date: 2026-05-20
Status: provider-free production boundary.

## Purpose

Tenant-scoped hashes protect durable technical references in logs, audit,
support, admin, exports and safe projections. They are useful only if the salt
material is not public, not shared across unsafe contexts and can be rotated.

This document defines the provider-free readiness gate for salt material before
any real endpoint, repository, provider, observability sink or support/export
surface uses tenant-scoped hashes in production.

## Current Boundary

The current implementation keeps placeholder salt material in code only to make
provider-free contracts and tests deterministic. These placeholders are not
production secrets.

The readiness evaluator:

- performs no database query;
- reads no environment variable or secret manager;
- calls no network, provider, storage, queue, LLM, embedding or vector DB;
- never returns raw salt material;
- allows placeholders outside production only as explicit non-production-ready
  fixtures;
- denies production when a placeholder, test, provider-free or contract salt is
  detected.

## Production Requirements

Before production, each tenant-scoped hash surface must define:

- purpose: audit cursor, WhatsApp reference, file reference, RAG clinical
  reference, billing reference or support ticket reference;
- non-secret salt version;
- salt material stored server-side only;
- manager ownership: environment secret or approved secret manager;
- rotation policy: manual planned or automated;
- rotation due date and rollback behavior when applicable;
- incident handling for credential exposure;
- ADR/spec update before any real provider or endpoint.

## Rotation Policy

The first production implementation must document whether each hash is:

- ephemeral and safe to invalidate during rotation, such as short-lived cursors;
- durable and requiring dual-read/dual-write during rotation, such as persisted
  audit/support references;
- recomputable from trusted internal source records only;
- non-recomputable and therefore requiring preserved old salt versions under
  strict access controls.

No module may silently rotate salt material if that would orphan audit,
billing, RAG, file, WhatsApp or support references.

## Fail-Closed Cases

Production salt readiness fails closed when:

- purpose is missing;
- salt version is missing;
- salt material is missing;
- salt version or material looks like provider-free, placeholder, contract,
  test, dummy, fake, example or replace/change marker;
- salt material is shorter than the production minimum;
- salt source is unknown or provider-free placeholder;
- rotation policy is missing, unknown or none;
- rotation is due or overdue.

## Non-Goals

This milestone does not:

- choose a final secret manager;
- read real secrets;
- add `.env` values;
- connect database, providers, storage or observability;
- migrate existing placeholder constants;
- approve production launch.

## Required Next Work

Before real providers are connected:

1. decide secret source and rotation ownership;
2. replace direct placeholder use in runtime paths with a salt provider
   boundary;
3. add static checks that block provider-free salt constants from production
   runtime wiring;
4. update Prisma/repository contracts where raw provider references are no
   longer required;
5. keep repository/endpoint adapters behind safe surface contracts until salt
   provider boundaries are reviewed;
6. run security review with legal/LGPD production blockers still open.
