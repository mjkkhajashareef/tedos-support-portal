/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  BillingModel,
  BillingOperationsStatus,
  RecoveryCategory,
  TrainingStage
} from './operations';
import type { Ticket, TicketTimelineEntry, TrainingLogEntry } from './tickets';

export enum UserRole {
  CEO = 'CEO',
  COO = 'COO',
  OPERATION_MANAGER = 'Operation Manager',
  SUPPORT_MANAGER = 'Support Manager',
  SUPPORT_EXECUTIVE = 'Support Executive',
  MARKETING_EXECUTIVE = 'Marketing Executive',
  FRANCHISE_COORDINATOR = 'Franchise Coordinator',
  TECHNICAL_TEAM = 'Technical Team',
  FINANCE = 'Finance',
  AI_ADMINISTRATOR = 'AI Administrator',
  DIRECTOR = 'Director',
}

export enum ModuleId {
  LOGIN = 'login',
  DASHBOARD = 'dashboard',
  COO_DASHBOARD = 'coo_dashboard',
  SUPPORT_EXECUTIVE_DASHBOARD = 'support_executive_dashboard',
  TICKETS = 'tickets',
  CLIENTS = 'clients',
  MY_CLIENTS = 'my_clients',
  CLIENT_ACTIVATION = 'client_activation',
  CLIENT_WORKSPACE = 'workspace',
  DAILY_WORK_LOG = 'worklog',
  WORK_LOG_HISTORY = 'worklog_history',
  OVER_SERVICE = 'over_service',
  FOLLOW_UP = 'followup',
  TRAINING = 'training',
  WHATSAPP = 'whatsapp',
  REPORTS = 'reports',
  NOTIFICATIONS = 'notifications',
  EXECUTIVE_INBOX = 'executive_inbox',
  AI_ASSISTANT = 'ai_assistant',
  AI_MESSAGE_STUDIO = 'ai_message_studio',
  SETTINGS = 'settings',
  USER_MANAGEMENT = 'user_management',
  ROLE_MANAGEMENT = 'role_management',
  POLICIES = 'policies',
  PAYROLL = 'payroll',
  CLIENT_USAGE_BILLING = 'client_usage_billing',
  SHIFT_MANAGEMENT = 'shift_management',
}

export const OFFICIAL_DEPARTMENTS = [
  'EdSof',
  'TaleemPro',
  'PhilSof',
  'Website',
  'Accounts Service',
  'Freelancing',
  'Operations',
  'Marketing',
  'Accounts Billing',
  'COO',
  'Director'
] as const;

export type OfficialDepartment = typeof OFFICIAL_DEPARTMENTS[number];

export interface ClientUsageBillingEntry {
  id: string;
  teId: string;
  clientName: string;
  contactName?: string;
  clientPhone?: string;
  operatorPhone?: string;
  department: OfficialDepartment | string;
  institutionTags?: string[];
  softwareUrl?: string;
  plan: string;
  billingModel?: BillingModel;
  perStudentRate?: number;
  studentCount: number;
  storageUsageGb: number;
  billingFrequency: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
  billingStartDate?: string;
  amcAmount: number;
  monthlySubscription?: number;
  setupAmount?: number;
  setupPaid?: number;
  setupRemaining?: number;
  subscriptionPaid?: number;
  monthsDue?: number;
  subscriptionDue?: number;
  totalOutstanding?: number;
  paymentStatus: 'Paid' | 'Pending' | 'Overdue' | 'Grace Period';
  lastPaymentDate: string;
  nextRenewalDate: string;
  operationsStatus: BillingOperationsStatus;
  sourceTab?: string;
  trainingStage?: TrainingStage;
  softwareUsage?: string;
  assignedExecutive?: string;
  recoveryCategory?: RecoveryCategory;
  overdueNoticeFlag?: string;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  deactivatedStudentsCount?: number;
  deactivatedStudentsSinceDate?: string;
  activeModules: string[];
  softwareLoginId?: string;
  softwarePassword?: string;
  remarks?: string;
  updatedAt: string;
}

export enum UserStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
  SUSPENDED = 'Suspended',
}

export interface User {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  role: UserRole;
  department: string;
  reportingManager: string;
  assignedRegion: string;
  assignedClients: string[];
  status: UserStatus;
  joiningDate: string;
  lastLogin: string;
  active: boolean;
  avatarUrl?: string;
  password?: string;
  aliases?: string[];
  baseSalary?: number;
  monthlyIncentive?: number;
  isFreelancer?: boolean;
  employmentType?: string;
  kpiScore?: number;
}

export interface UserCreate {
  employeeId: string;
  name: string;
  designation: string;
  email: string;
  mobile: string;
  role: UserRole;
  department: string;
  reportingManager: string;
  assignedRegion: string;
  joiningDate: string;
  password?: string;
  assignedClients?: string[];
  baseSalary?: number;
  monthlyIncentive?: number;
  isFreelancer?: boolean;
}

export interface UserUpdate extends Partial<UserCreate> {
  id: string;
  status?: UserStatus;
  active?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'warning' | 'success' | 'error';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface Session {
  user: User;
  tokens: AuthTokens;
  rememberMe: boolean;
}

export enum ClientLifecycleStatus {
  LEAD = 'Lead',
  PROSPECT = 'Prospect',
  ACTIVE = 'Active',
  SUSPENDED = 'Suspended',
  CHURNED = 'Churned',
}

export interface Subscription {
  id: string;
  plan: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Expired' | 'Cancelled';
}

export interface Product {
  id: string;
  name: string;
  features: string[];
  subscriptionId?: string;
}

export interface Assignment {
  userId: string;
  role: string;
  assignedDate: string;
}

export interface EnterpriseHook {
  id: string;
  type: 'WhatsApp' | 'DLT' | 'Email' | 'ERP';
  enabled: boolean;
  config: Record<string, string>;
}

export interface SupportClient {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  status: 'Critical' | 'Warning' | 'Active' | 'Inactive';
  lifecycleStatus: ClientLifecycleStatus;
  subscriptions: Subscription[];
  products: Product[];
  assignments: Assignment[];
  enterpriseHooks: EnterpriseHook[];
  assignedExecutive: string;
  softwareDetails: {
    version: string;
    licenseType: string;
    expiryDate: string;
    lastBackupDate: string;
  };
  healthStatus: number;
  recentActivityTimestamp: string;
  teId?: string;
  clientContact?: number | string;
  operatorContact?: number | string;
  assignedSupport?: string;
  department?: string;
  institutionTags?: string[];
  plan?: string;
  billingModel?: BillingModel;
  trainingStage?: TrainingStage;
  operationsStatus?: BillingOperationsStatus;
  lastContactDate?: string;
  nextFollowUpDate?: string;
  softwareUsageSnapshot?: 'Regular User' | 'Not Using' | 'Need Training';
  recoveryAction?: RecoveryCategory | string;
  url?: string;
  deploymentUrl?: string;
  softwareUrl?: string;
  softwareLogin?: string;
  noteSaad?: string;
  specialManagerRemark?: string;
  monthlyIncentive?: string | number;
  lastWorkSummary?: string;
  clientSatisfactionKpi?: string;
  coPilotNote?: string;
  googleMapLink?: string;
  ultimateResponse1?: string;
  dltSmsStatus?: string;
  paymentGatewayStatus?: string;
  whatsappApiStatus?: string;
}

export interface MOU {
  id: string;
  startDate: string;
  endDate: string;
  documentUrl: string;
}

export interface Quotation {
  id: string;
  amount: number;
  date: string;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected';
}

export interface Invoice {
  id: string;
  amount: number;
  dueDate: string;
  status: 'Pending' | 'Paid' | 'Overdue';
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  method: 'Bank Transfer' | 'UPI' | 'Cheque';
}

export interface Receipt {
  id: string;
  invoiceId: string;
  amount: number;
  date: string;
}

export interface Document {
  id: string;
  name: string;
  type: string;
  url: string;
  uploadedAt: string;
}

export interface PaymentGatewayConfig {
  merchantId: string;
  apiKey: string;
}

export interface WebsiteConfig {
  url: string;
  domain: string;
  hostingExpiry: string;
  sslExpiry: string;
  workspaceEmail: string;
}

export interface Client360 {
  id: string;
  name: string;
  basicInfo: {
    phone: string;
    email: string;
    address: string;
  };
  products: Product[];
  services: string[];
  mou: MOU[];
  quotations: Quotation[];
  invoices: Invoice[];
  payments: Payment[];
  receipts: Receipt[];
  trainingLogs: TrainingLogEntry[];
  supportTickets: Ticket[];
  developmentRequests: string[];
  documents: Document[];
  dltInfo: { registered: boolean; entityId: string };
  whatsappInfo: { enabled: boolean; number: string };
  paymentGateway: PaymentGatewayConfig;
  website: WebsiteConfig;
  assignments: {
    executiveId: string;
    managerId: string;
  };
  timeline: TicketTimelineEntry[];
}

export interface Client360Repository {
  getById: (id: string) => Promise<Client360 | null>;
  list: () => Promise<Client360[]>;
  update: (client: Client360) => Promise<Client360>;
}

export interface Client360Context {
  client: Client360 | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}
