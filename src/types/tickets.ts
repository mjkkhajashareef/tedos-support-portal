/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WorkLogEntry {
  id: string;
  ticketId?: string;
  clientId: string;
  clientName: string;
  timestamp: string;
  date: string;
  time: string;
  executiveName: string;
  teId: string;
  category: string;
  details: string;
  status: string;
  nextFollowUpDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  durationMinutes: number;
  remarks: string;
  syncStatus: 'Synchronized' | 'Pending Sync' | 'Pending Proof Sync';
  issueCategory?: string;
  workType?: string;
  proofLink?: string;
  startTime?: string;
  endTime?: string;
  duration?: string;
  remarksClient?: string;
  supportName?: string;
  softwareUsage?: 'Regular User' | 'Not Using' | 'Need Training';
  approvalStatus?: 'Approved' | 'Pending' | 'Rejected';
  approvalRemark?: string;
  flagReason?: string;
  isProofPending?: boolean;
  proofPendingDate?: string;
  proofUpdatedAt?: string;
  internalNote?: string;
  managerRemark?: string;
  cooRemark?: string;
  executiveReply?: string;
  executiveReplyTimestamp?: string;
  saadNote?: string;
  specialManagerRemark?: string;
  proofMissingReason?: string;
  clientStatus?: 'Happy' | 'Unhappy';
  lastWorkSummary?: string;
  clientSatisfactionKpi?: string;
  monthlyIncentive?: string;
  coPilotNote?: string;
  callStatus?: string;
  workStatus?: string;
  clientStatusRisk?: 'Normal' | 'At Risk' | 'High Priority' | 'Unhappy' | 'Overdue';
  summary?: string;
}

export interface FollowUpTracker {
  id: string;
  ticketId?: string;
  clientId: string;
  clientName: string;
  teId: string;
  executiveName: string;
  scheduledDate: string;
  scheduledTime: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  lastContactDate: string;
  status: 'Pending' | 'Completed' | 'Rescheduled' | 'Escalated' | 'Cancelled';
  reason: string;
  remarks?: string;
  nextAction?: string;
  syncStatus: 'Synchronized' | 'Pending Sync';
}

export enum TicketStatus {
  NEW = 'New',
  ASSIGNED = 'Assigned',
  IN_PROGRESS = 'In Progress',
  WAITING_FOR_CUSTOMER = 'Waiting for Customer',
  FOLLOW_UP_SCHEDULED = 'Follow-up Scheduled',
  RESOLVED = 'Resolved',
  CLOSED = 'Closed',
  REOPENED = 'Reopened',
  ON_HOLD = 'On Hold',
  ESCALATED = 'Escalated',
  CANCELLED = 'Cancelled',
}

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export enum IssueCategory {
  TECHNICAL = 'Technical',
  BILLING = 'Billing',
  FEATURE_REQUEST = 'Feature Request',
  TRAINING = 'Training',
  DOMAIN_HOSTING = 'Domain & Hosting',
  OTHER = 'Other',
}

export enum IssueType {
  BUG = 'Bug',
  REQUEST = 'Request',
  QUERY = 'Query',
}

export enum EscalationStatus {
  NONE = 'None',
  LEVEL1 = 'Level 1',
  LEVEL2 = 'Level 2',
  MANAGEMENT = 'Management',
}

export enum DevApprovalStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
}

export interface TicketComment {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: string;
  isInternal: boolean;
}

export interface TransitionHistoryEntry {
  id: string;
  fromStatus: TicketStatus;
  toStatus: TicketStatus;
  timestamp: string;
  performedBy: string;
  notes: string;
}

export interface WorkflowHook {
  id: string;
  type: 'WhatsApp' | 'DLT' | 'Email';
  enabled: boolean;
  config: Record<string, string>;
}

export type TimelineEntryType =
  | 'Ticket Created'
  | 'Assigned'
  | 'Work Log Added'
  | 'Follow-up Scheduled'
  | 'WhatsApp Sent'
  | 'Training Conducted'
  | 'Issue Escalated'
  | 'Resolved'
  | 'Closed';

export interface TicketTimelineEntry {
  id: string;
  type: TimelineEntryType;
  timestamp: string;
  performedBy: string;
  notes: string;
}

export interface WhatsAppLogMetadata {
  id: string;
  templateId: string;
  templateName: string;
  timestamp: string;
  recipientPhone: string;
  status: 'Sent' | 'Delivered' | 'Read';
  text: string;
}

export interface TrainingLogEntry {
  id: string;
  topic: string;
  date: string;
  durationMinutes: number;
  attendeesCount: number;
  notes?: string;
  conductedBy: string;
}

export interface AttachmentArchitecture {
  id: string;
  name: string;
  sizeBytes: number;
  fileType: 'Image' | 'PDF' | 'Video' | 'Document';
  uploadedAt: string;
  uploadedBy: string;
}

export interface Ticket {
  id: string;
  teId: string;
  clientId: string;
  clientName: string;
  productId: string;
  issueCategory: IssueCategory;
  issueType: IssueType;
  issueDescription: string;
  priority: TicketPriority;
  status: TicketStatus;
  slaExpiry: string;
  escalationStatus: EscalationStatus;
  devApprovalStatus: DevApprovalStatus;
  requiresTraining: boolean;
  assignedExecutive: string;
  createdBy: string;
  createdDate: string;
  updatedDate: string;
  resolutionSummary?: string;
  closedDate?: string;
  history: TransitionHistoryEntry[];
  timeline: TicketTimelineEntry[];
  workLogs: WorkLogEntry[];
  followUps: FollowUpTracker[];
  whatsappLogs: WhatsAppLogMetadata[];
  trainingLogs: TrainingLogEntry[];
  attachments: AttachmentArchitecture[];
  internalComments: TicketComment[];
  raisedBy?: string;
  raisedFrom?: string;
  raisedTo?: string;
  fromRole?: string;
  assignedToRole?: string;
  assignedTo?: string;
  solvedBy?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  ultimateResponse1?: string;
  resolutionNote?: string;
  issue?: string;
  createdAt?: string;
}

export interface OverServiceEntry {
  id: string;
  clientId: string;
  teId?: string;
  clientName: string;
  clientPhone?: string;
  billingModel?: string;
  date: string;
  executiveName: string;
  workflowStage?: import('./operations').OverServiceWorkflowStage;
  dltSms: string;
  dltEntityId?: string;
  dltConfig?: import('./operations').DltSmsServiceConfig;
  paymentGateway: string;
  paymentMerchantId?: string;
  paymentGatewayConfig?: import('./operations').PaymentGatewayServiceConfig;
  whatsappApi: string;
  whatsappWabaNumber?: string;
  whatsappApiConfig?: import('./operations').WhatsappApiServiceConfig;
  websiteConfig?: import('./operations').WebsiteHostingServiceConfig;
  addonSoftwares?: import('./operations').AddonSoftwareModuleEntry[];
  customAddonSoftwareName?: string;
  activeSummaryBadge?: string;
  overServiceDetails: string;
  status: 'Active' | 'Pending' | 'In Progress' | 'Completed';
  remarks?: string;
  updatedAt?: string;
  sheetSynced?: boolean;
}

export interface TicketCreate extends Omit<Ticket, 'id' | 'history' | 'timeline' | 'workLogs' | 'followUps' | 'whatsappLogs' | 'trainingLogs' | 'attachments' | 'internalComments' | 'createdDate' | 'updatedDate'> {}

export interface TicketUpdate extends Partial<Omit<Ticket, 'id' | 'history' | 'timeline' | 'workLogs' | 'followUps' | 'whatsappLogs' | 'trainingLogs' | 'attachments' | 'internalComments'>> {}

export interface TicketRepository {
  getById: (id: string) => Promise<Ticket | null>;
  list: () => Promise<Ticket[]>;
  create: (ticket: TicketCreate) => Promise<Ticket>;
  update: (id: string, ticket: TicketUpdate) => Promise<Ticket>;
}

export interface TicketWorkflowService {
  escalate: (ticketId: string, level: EscalationStatus) => Promise<Ticket>;
  requestDevApproval: (ticketId: string) => Promise<Ticket>;
  approveDev: (ticketId: string) => Promise<Ticket>;
  routeToTraining: (ticketId: string) => Promise<Ticket>;
}
