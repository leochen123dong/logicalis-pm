/**
 * @logicalis/notifications — Public surface.
 */

export { dispatch, dispatchFromTemplate } from './dispatcher.js';
export type { DispatchOptions } from './dispatcher.js';

export type {
  Channel,
  NotificationPayload,
  NotificationResult,
  RecipientContact,
} from './types.js';
export { ALL_CHANNELS } from './types.js';

export {
  renderTemplate,
  TEMPLATES,
  opportunityWonTemplate,
  projectAssignedTemplate,
  milestoneDueTemplate,
  documentApprovedTemplate,
  ticketCreatedTemplate,
  slaBreachTemplate,
} from './templates/index.js';
export type {
  TemplateContext,
  TemplateOutput,
  OpportunityWonContext,
  ProjectAssignedContext,
  MilestoneDueContext,
  DocumentApprovedContext,
  TicketCreatedContext,
  SlaBreachContext,
} from './templates/index.js';

export type { Logger, LogLevel } from './logger.js';
export { defaultLogger } from './logger.js';