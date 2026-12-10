/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AttachmentArchitecture, IssueCategory, IssueType, Ticket, TicketCreate, TicketUpdate } from './tickets';

export enum SOPStatus { DRAFT = 'Draft', APPROVED = 'Approved', DEPRECATED = 'Deprecated' }
export enum SOPSeverity { LOW = 'Low', MEDIUM = 'Medium', HIGH = 'High', CRITICAL = 'Critical' }
export enum ArticleStatus { DRAFT = 'Draft', PUBLISHED = 'Published', ARCHIVED = 'Archived' }

export interface ResolutionStep {
  stepNumber: number;
  title: string;
  description: string;
  expectedResult: string;
  isMandatory: boolean;
  estimatedTimeMinutes: number;
}

export interface SOP {
  id: string;
  title: string;
  productId: string;
  module: string;
  issueCategory: IssueCategory;
  issueType: IssueType;
  severity: SOPSeverity;
  version: string;
  status: SOPStatus;
  createdBy: string;
  approvedBy?: string;
  lastUpdated: string;
  resolutionChecklist: ResolutionStep[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  productId: string;
  category: string;
  keywords: string[];
  symptoms: string[];
  rootCause: string;
  solution: string;
  attachments: AttachmentArchitecture[];
  relatedSopIds: string[];
  relatedTicketIds: string[];
  tags: string[];
  status: ArticleStatus;
}

export interface KnownIssue {
  id: string;
  productId: string;
  description: string;
  temporaryWorkaround: string;
  permanentFix: string;
  fixedVersion: string;
  releaseNotes: string;
}

export interface ResolutionTemplate {
  id: string;
  name: string;
  internalResolution: string;
  customerResponse: string;
  whatsappTemplateReference: string;
  emailTemplateReference: string;
}

export interface TicketKnowledgeMapping {
  ticketId: string;
  sopId?: string;
  kbArticleId?: string;
  knownIssueId?: string;
  templateId?: string;
}

export interface KnowledgeRepository {
  listSops: () => Promise<SOP[]>;
  listArticles: () => Promise<KnowledgeArticle[]>;
  listKnownIssues: () => Promise<KnownIssue[]>;
  listTemplates: () => Promise<ResolutionTemplate[]>;
  search: (query: string, criteria: Record<string, string>) => Promise<any[]>;
}

export interface KnowledgeContext {
  sops: SOP[];
  articles: KnowledgeArticle[];
  knownIssues: KnownIssue[];
  templates: ResolutionTemplate[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export interface TicketContext {
  tickets: Ticket[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createTicket: (data: TicketCreate) => Promise<void>;
  updateTicket: (id: string, data: TicketUpdate) => Promise<void>;
}

export interface InternalMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientId: string;
  recipientName: string;
  recipientRole?: string;
  recipientType: 'individual' | 'role' | 'all';
  subject: string;
  body: string;
  priority: 'Normal' | 'Important' | 'Urgent';
  timestamp: string;
  date?: string;
  time?: string;
  read: boolean;
  readBy?: string[];
  clientId?: string;
  clientName?: string;
  ticketId?: string;
  replyToId?: string;
}

export interface ActiveWorkLogSession {
  clientId: string;
  clientName: string;
  teId: string;
  startTime: string;
  startTimestamp: number;
  isTimerRunning: boolean;
  issueCategory: string;
  workType: string;
  callStatus: string;
  summary: string;
  clientStatus: 'Happy' | 'Unhappy' | '';
  endTime: string;
  durationMinutes: number;
  durationFormatted: string;
  proofLink: string;
  hasProofDropdown: 'yes_now' | 'pending' | 'no';
  strongReason: string;
  nextFollowUpDate: string;
}

export interface ShiftRecord {
  id: string;
  userId: string;
  employeeId: string;
  executiveName: string;
  role: string;
  date: string;
  shiftStartTime: string;
  shiftStartTimestamp?: number;
  shiftEndTime?: string;
  shiftEndTimestamp?: number;
  breakMinutes: number;
  targetShiftMinutes: number;
  status: 'Active' | 'Completed';
  notes?: string;
  updatedAt?: string;
}
