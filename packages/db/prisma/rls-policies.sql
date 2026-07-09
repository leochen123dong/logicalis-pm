-- =============================================================================
-- Logicalis PM — Row-Level Security policies
-- -----------------------------------------------------------------------------
-- Intent:
--   The platform is self-hosted (single Logicalis tenant) but the data model
--   carries `"tenantId"` everywhere. These policies enforce per-tenant isolation
--   at the database level so a missing WHERE clause in application code can
--   never leak data across tenants.
--
-- Usage:
--   1. Migrations create tables (Prisma migrate dev / deploy).
--   2. THIS file is then applied: `psql "$DATABASE_URL" -f rls-policies.sql`.
--      We keep RLS as raw SQL rather than Prisma migrations because Prisma
--      does not yet model RLS DDL.
--   3. Connection pool / application code calls
--        SELECT set_config('app."tenantId"', $1, true);
--      at the start of every transaction. The Prisma extension in
--      `src/extensions/tenant-context.ts` automates this.
--
-- Why FORCE ROW LEVEL SECURITY?
--   The table owner (the role that ran CREATE TABLE) would otherwise bypass
--   RLS by default. `FORCE` makes policies apply to the owner too. The
--   application connects as a dedicated, non-superuser role.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Helper: set the per-transaction tenant GUC.
-- -----------------------------------------------------------------------------
-- The third argument `true` scopes the GUC to the current transaction, so it
-- can never leak to another connection in the pool.
CREATE OR REPLACE FUNCTION set_tenant_context(tenant_uuid uuid) RETURNS void AS $$
BEGIN
  PERFORM set_config('app."tenantId"', tenant_uuid::text, true);
END;
$$ LANGUAGE plpgsql;

-- Helper to read the current tenant GUC safely. Returns NULL when unset,
-- which is what every RLS policy below relies on (`current_setting(..., true)`
-- returns NULL instead of raising).
CREATE OR REPLACE FUNCTION current_tenant_id() RETURNS uuid AS $$
BEGIN
  RETURN NULLIF(current_setting('app.tenant_id', true), '')::uuid;
EXCEPTION
  WHEN invalid_text_representation THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- -----------------------------------------------------------------------------
-- Identity & Tenancy
-- -----------------------------------------------------------------------------

ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "users";
CREATE POLICY tenant_isolation ON "users"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "roles" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "roles";
CREATE POLICY tenant_isolation ON "roles"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- `user_roles` does not have its own "tenantId" — it is resolved transitively
-- through `users`. The policy joins to `users` to enforce isolation.
ALTER TABLE "user_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_roles" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "user_roles";
CREATE POLICY tenant_isolation ON "user_roles"
  USING (
    EXISTS (
      SELECT 1 FROM "users" u
      WHERE u.id = "user_roles"."userId"
        AND u."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "users" u
      WHERE u.id = "user_roles"."userId"
        AND u."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  );

ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "audit_logs";
CREATE POLICY tenant_isolation ON "audit_logs"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- `tenants` and `permissions` are intentionally NOT RLS-protected:
--   * tenants: the bootstrap connection (and admin tooling) must read the
--     tenant row by id to discover what tenant context to set.
--   * permissions: a global, immutable code lookup shared by every tenant.

-- -----------------------------------------------------------------------------
-- Customer & Commercial
-- -----------------------------------------------------------------------------

ALTER TABLE "customers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "customers" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "customers";
CREATE POLICY tenant_isolation ON "customers"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "contacts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contacts" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "contacts";
CREATE POLICY tenant_isolation ON "contacts"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "opportunities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "opportunities" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "opportunities";
CREATE POLICY tenant_isolation ON "opportunities"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "quotes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quotes" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "quotes";
CREATE POLICY tenant_isolation ON "quotes"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "quote_line_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quote_line_items" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "quote_line_items";
CREATE POLICY tenant_isolation ON "quote_line_items"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "contracts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contracts" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "contracts";
CREATE POLICY tenant_isolation ON "contracts"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "sows" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sows" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "sows";
CREATE POLICY tenant_isolation ON "sows"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- -----------------------------------------------------------------------------
-- Delivery
-- -----------------------------------------------------------------------------

ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "projects" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "projects";
CREATE POLICY tenant_isolation ON "projects"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- `phases`, `milestones`, `tasks`, `risks`, `issues`, `change_orders`,
-- `project_members` inherit "tenantId" from their project. We mirror the
-- pattern used in the API: a service-layer invariant that always writes the
-- parent's "tenantId" onto the child. RLS keeps the invariant honest.

ALTER TABLE "phases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "phases" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "phases";
CREATE POLICY tenant_isolation ON "phases"
  USING (
    EXISTS (
      SELECT 1 FROM "projects" p
      WHERE p.id = "phases"."projectId"
        AND p."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "projects" p
      WHERE p.id = "phases"."projectId"
        AND p."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  );

ALTER TABLE "milestones" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "milestones" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "milestones";
CREATE POLICY tenant_isolation ON "milestones"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "tasks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tasks" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "tasks";
CREATE POLICY tenant_isolation ON "tasks"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "risks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "risks" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "risks";
CREATE POLICY tenant_isolation ON "risks"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "issues" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "issues" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "issues";
CREATE POLICY tenant_isolation ON "issues"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "change_orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "change_orders" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "change_orders";
CREATE POLICY tenant_isolation ON "change_orders"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "project_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "project_members" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "project_members";
CREATE POLICY tenant_isolation ON "project_members"
  USING (
    EXISTS (
      SELECT 1 FROM "projects" p
      WHERE p.id = "project_members"."projectId"
        AND p."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "projects" p
      WHERE p.id = "project_members"."projectId"
        AND p."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  );

-- -----------------------------------------------------------------------------
-- Assets & Documents
-- -----------------------------------------------------------------------------

ALTER TABLE "asset_devices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "asset_devices" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "asset_devices";
CREATE POLICY tenant_isolation ON "asset_devices"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "licenses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "licenses" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "licenses";
CREATE POLICY tenant_isolation ON "licenses"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "documents" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "documents";
CREATE POLICY tenant_isolation ON "documents"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "document_approvals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "document_approvals" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "document_approvals";
CREATE POLICY tenant_isolation ON "document_approvals"
  USING (
    EXISTS (
      SELECT 1 FROM "documents" d
      WHERE d.id = "document_approvals".document_id
        AND d."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "documents" d
      WHERE d.id = "document_approvals".document_id
        AND d."tenantId" = (current_setting('app.tenant_id', true))::uuid
    )
  );

ALTER TABLE "files" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "files" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "files";
CREATE POLICY tenant_isolation ON "files"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- -----------------------------------------------------------------------------
-- After-sales
-- -----------------------------------------------------------------------------

ALTER TABLE "tickets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tickets" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "tickets";
CREATE POLICY tenant_isolation ON "tickets"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "ticket_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ticket_events" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "ticket_events";
CREATE POLICY tenant_isolation ON "ticket_events"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "sla_policies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sla_policies" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "sla_policies";
CREATE POLICY tenant_isolation ON "sla_policies"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "sla_breaches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sla_breaches" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "sla_breaches";
CREATE POLICY tenant_isolation ON "sla_breaches"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "csat_responses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "csat_responses" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "csat_responses";
CREATE POLICY tenant_isolation ON "csat_responses"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- -----------------------------------------------------------------------------
-- System
-- -----------------------------------------------------------------------------

ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notifications" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "notifications";
CREATE POLICY tenant_isolation ON "notifications"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "webhook_outbox" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "webhook_outbox" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "webhook_outbox";
CREATE POLICY tenant_isolation ON "webhook_outbox"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "integrations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "integrations" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "integrations";
CREATE POLICY tenant_isolation ON "integrations"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- -----------------------------------------------------------------------------
-- Solution Library (方案库)
-- -----------------------------------------------------------------------------

ALTER TABLE "solution_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "solution_templates" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "solution_templates";
CREATE POLICY tenant_isolation ON "solution_templates"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

ALTER TABLE "boq_line_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "boq_line_templates" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "boq_line_templates";
CREATE POLICY tenant_isolation ON "boq_line_templates"
  USING ("tenantId" = (current_setting('app.tenant_id', true))::uuid)
  WITH CHECK ("tenantId" = (current_setting('app.tenant_id', true))::uuid);

-- =============================================================================
-- Bypass role for migrations and admin tooling
-- -----------------------------------------------------------------------------
-- Migrations run as the table owner / a superuser-style role that we want
-- to keep OUT of the RLS perimeter. The application role, in contrast, is a
-- non-superuser `logicalis_app` that hits every policy above. Migrations
-- connect as `postgres` (or whatever the owner is), so they can create /
-- drop tables freely without us adding `BYPASSRLS` to that role.
-- =============================================================================
