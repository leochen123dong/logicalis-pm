/**
 * Template registry — maps an event-type string to a render function
 * that turns its typed context into { title, body }.
 *
 * Adding a new event:
 *   1. Create a new `xxx.ts` in this directory.
 *   2. Add it to TEMPLATES below.
 *   3. Update the `NotificationEventType` enum in
 *      `@logicalis/shared-types` to include the new event.
 */

import { opportunityWonTemplate } from './opportunity-won.js';
import type { OpportunityWonContext } from './opportunity-won.js';
import { projectAssignedTemplate } from './project-assigned.js';
import type { ProjectAssignedContext } from './project-assigned.js';
import { milestoneDueTemplate } from './milestone-due.js';
import type { MilestoneDueContext } from './milestone-due.js';
import { documentApprovedTemplate } from './document-approved.js';
import type { DocumentApprovedContext } from './document-approved.js';
import { ticketCreatedTemplate } from './ticket-created.js';
import type { TicketCreatedContext } from './ticket-created.js';
import { slaBreachTemplate } from './sla-breach.js';
import type { SlaBreachContext } from './sla-breach.js';

export type TemplateContext =
  | { eventType: 'OPPORTUNITY_WON'; ctx: OpportunityWonContext }
  | { eventType: 'PROJECT_ASSIGNED'; ctx: ProjectAssignedContext }
  | { eventType: 'MILESTONE_DUE'; ctx: MilestoneDueContext }
  | { eventType: 'DOCUMENT_APPROVED'; ctx: DocumentApprovedContext }
  | { eventType: 'TICKET_CREATED'; ctx: TicketCreatedContext }
  | { eventType: 'SLA_BREACH_WARNING' | 'SLA_BREACHED'; ctx: SlaBreachContext };

export type TemplateOutput = { title: string; body: string };

export const TEMPLATES: Record<TemplateContext['eventType'], (ctx: unknown) => TemplateOutput> = {
  OPPORTUNITY_WON: (ctx) => opportunityWonTemplate(ctx as OpportunityWonContext),
  PROJECT_ASSIGNED: (ctx) => projectAssignedTemplate(ctx as ProjectAssignedContext),
  MILESTONE_DUE: (ctx) => milestoneDueTemplate(ctx as MilestoneDueContext),
  DOCUMENT_APPROVED: (ctx) => documentApprovedTemplate(ctx as DocumentApprovedContext),
  TICKET_CREATED: (ctx) => ticketCreatedTemplate(ctx as TicketCreatedContext),
  SLA_BREACH_WARNING: (ctx) => slaBreachTemplate(ctx as SlaBreachContext),
  SLA_BREACHED: (ctx) => slaBreachTemplate(ctx as SlaBreachContext),
};

export function renderTemplate(input: TemplateContext): TemplateOutput {
  const fn = TEMPLATES[input.eventType];
  if (!fn) {
    throw new Error(`No template registered for event type: ${input.eventType}`);
  }
  return fn(input.ctx);
}

// Re-export individual templates for callers that want to use them
// outside the registry (e.g. unit tests, CLI tooling).
export {
  opportunityWonTemplate,
  projectAssignedTemplate,
  milestoneDueTemplate,
  documentApprovedTemplate,
  ticketCreatedTemplate,
  slaBreachTemplate,
};
export type {
  OpportunityWonContext,
  ProjectAssignedContext,
  MilestoneDueContext,
  DocumentApprovedContext,
  TicketCreatedContext,
  SlaBreachContext,
};