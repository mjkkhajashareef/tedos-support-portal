/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, UserRole, UserStatus, SupportClient } from '../types';

const USER_DIRECTORY_KEY = 'tedos_user_directory_v4';

// Legacy demo or unapproved names that must be purged
const PURGED_DEMO_NAMES = new Set([
  'asad',
  'te-sup-101',
  'asad@technoevident.com',
  'asad@philsof.com',
  'ikhlas',
  'mahek',
  'iman',
  'zaid',
  'sufiyan',
  'siddiq',
  'zeeshan',
  'zubair',
  'awais',
  'anwar',
  'hussain',
  'hafsa',
  'samreen',
  'afshan',
  'afreen',
  'farhana',
  'imran',
  'hiba',
  'sameer',
  'summaiya',
  'rahul sharma',
  'sneha patel',
  'vikram rathore',
  'amit verma',
  'saad',
  'saad (support manager)'
]);

export const MASTER_DIRECTOR_USER: User = {
  id: 'usr-director-philsof',
  employeeId: 'DIR-001',
  name: 'Techno Admin',
  email: 'azhaer@philsof.com',
  mobile: '9394419813',
  role: UserRole.DIRECTOR,
  department: 'Executive Leadership',
  reportingManager: 'Board of Directors',
  assignedRegion: 'Global',
  assignedClients: [],
  designation: 'Director / Techno Admin',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-01-01',
  lastLogin: new Date().toISOString(),
  active: true,
  password: '',
  aliases: ['azhaer@philsof.com', 'support@philsof.com', 'admin@philsof.com', 'director@technoevident.com', 'techno admin'],
  baseSalary: 120000,
  monthlyIncentive: 15000
};

export const MASTER_COO_USER: User = {
  id: 'usr-coo-shareef',
  employeeId: 'COO-001',
  name: 'Khaja Shareef',
  email: 'coo@philsof.com',
  mobile: '9160633333',
  role: UserRole.COO,
  department: 'Operations & Auditing',
  reportingManager: 'Techno Admin',
  assignedRegion: 'Global',
  assignedClients: [],
  designation: 'Chief Operating Officer (COO)',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-02-01',
  lastLogin: new Date().toISOString(),
  active: true,
  password: '',
  aliases: ['coo@philsof.com', 'coo@technoevident.com', 'khaja shareef', 'shareef'],
  baseSalary: 25000,
  monthlyIncentive: 2000
};

export const MASTER_SUPPORT_MANAGER_USER: User = {
  id: 'usr-mgr-support',
  employeeId: 'MGR-003',
  name: 'Syed (Support Manager)',
  email: 'manager@philsof.com',
  mobile: '9063807153',
  role: UserRole.SUPPORT_MANAGER,
  department: 'Customer Support',
  reportingManager: 'Khaja Shareef (COO)',
  assignedRegion: 'Global',
  assignedClients: [],
  designation: 'Support Manager',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-03-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['manager@philsof.com', 'manager@technoevident.com', 'supportmanager@technoevident.com', 'sm@philsof.com', 'syed', 'mgr-003', 'mgr-001'],
  baseSalary: 15000,
  monthlyIncentive: 2000
};

export const MASTER_OPERATION_MANAGER_USER: User = {
  id: 'usr-mgr-operation',
  employeeId: 'OPM-002',
  name: 'Operation Manager',
  email: 'om@philsof.com',
  mobile: '9100000004',
  role: UserRole.OPERATION_MANAGER,
  department: 'Operations',
  reportingManager: 'Khaja Shareef (COO)',
  assignedRegion: 'Global',
  assignedClients: [],
  designation: 'Operation Manager',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-03-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['om@philsof.com', 'operationmanager@technoevident.com', 'operation@technoevident.com', 'om@technoevident.com', 'opm-002', 'opm-001'],
  baseSalary: 25000,
  monthlyIncentive: 2000
};

export const UMAR_FAROOQ_USER: User = {
  id: 'usr-sup-umar',
  employeeId: 'TE-SUP-0020',
  name: 'Umar Farooq',
  email: 'umarfarooq.adb@gmail.com',
  mobile: '9949540619',
  role: UserRole.SUPPORT_EXECUTIVE,
  department: 'Customer Support',
  reportingManager: 'Mohammed Khaja Shareef (COO)',
  assignedRegion: 'All India',
  assignedClients: [],
  designation: 'Senior Support Executive',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-04-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['umarfarooq.adb@gmail.com', 'umarfarooq,adb@gmail.com', 'umarfarooq913344@gmail.com', 'te-sup-0020', 'te-sup-110', 'tesup0020', 'umar'],
  baseSalary: 15000,
  monthlyIncentive: 2000
};

export const FARMAN_SHAMS_USER: User = {
  id: 'usr-sup-farman',
  employeeId: 'TE-SUP-0016',
  name: 'Farman',
  email: 'farmanshamszain@gmail.com',
  mobile: '9063274241',
  role: UserRole.SUPPORT_EXECUTIVE,
  department: 'Customer Support',
  reportingManager: 'Khaja Shareef (COO)',
  assignedRegion: 'All India',
  assignedClients: [],
  designation: 'Support Executive',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-05-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['farmanshamszain@gmail.com', 'te-sup-0016', 'te-sup-111', 'tesup0016', 'farman'],
  baseSalary: 15000,
  monthlyIncentive: 2000
};

export const HANEEF_USER: User = {
  id: 'usr-sup-haneef',
  employeeId: 'TE-SUP-0017',
  name: 'Haneef',
  email: 'haneefmohdamz@gmail.com',
  mobile: '9800000112',
  role: UserRole.SUPPORT_EXECUTIVE,
  department: 'Customer Support',
  reportingManager: 'Khaja Shareef (COO)',
  assignedRegion: 'All India',
  assignedClients: [],
  designation: 'Support Executive',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-06-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['haneefmohdamz@gmail.com', 'hameemohdamz@gmail.com', 'te-sup-0017', 'te-sup-112', 'tesup0017', 'haneef'],
  baseSalary: 13000,
  monthlyIncentive: 2000
};

export const SUMAYYA_USER: User = {
  id: 'usr-sup-sumayya',
  employeeId: 'TE-SUP-0021',
  name: 'Sumayya',
  email: 'boghdadiabdullah607@gmail.com',
  mobile: '9063269242',
  role: UserRole.SUPPORT_EXECUTIVE,
  department: 'Customer Support',
  reportingManager: 'Khaja Shareef (COO)',
  assignedRegion: 'All India',
  assignedClients: [],
  designation: 'Support Executive',
  status: UserStatus.ACTIVE,
  joiningDate: '2023-07-01',
  lastLogin: new Date().toISOString(),
  active: true,
  aliases: ['boghdadiabdullah607@gmail.com', 'te-sup-0021', 'te-sup-113', 'tesup0021', 'sumayya'],
  baseSalary: 10000,
  monthlyIncentive: 2000
};

export const DEFAULT_USERS: User[] = [
  MASTER_DIRECTOR_USER,
  MASTER_COO_USER,
  MASTER_SUPPORT_MANAGER_USER,
  MASTER_OPERATION_MANAGER_USER,
  UMAR_FAROOQ_USER,
  FARMAN_SHAMS_USER,
  HANEEF_USER,
  SUMAYYA_USER
];

export const loadStoredUsers = (): User[] => {
  if (typeof window === 'undefined') return DEFAULT_USERS;
  try {
    const raw = localStorage.getItem(USER_DIRECTORY_KEY);
    if (raw) {
      const parsed: User[] = JSON.parse(raw);
      // Filter out any old demo users ("Rahul Sharma", "Sneha Patel", etc.)
      const cleaned = parsed.filter(u => {
        if (!u) return false;
        const lower = (u.name || '').trim().toLowerCase();
        const first = lower.split(' ')[0];
        if (PURGED_DEMO_NAMES.has(lower) || PURGED_DEMO_NAMES.has(first)) return false;
        if (u.id && u.id.includes('sheet-') && !DEFAULT_USERS.some(d => d.name.toLowerCase().includes(first))) return false;
        return true;
      });

      // If users exist in storage, return them directly without overwriting edited fields with hardcoded defaults!
      if (cleaned.length > 0) {
        // Ensure Director account exists if missing
        const hasDirector = cleaned.some(
          u => u.role === UserRole.DIRECTOR || (u.email || '').toLowerCase() === 'azhaer@philsof.com'
        );
        if (!hasDirector) {
          cleaned.unshift(MASTER_DIRECTOR_USER);
        }
        return cleaned;
      }
    }
  } catch (err) {
    console.error('Failed to load user directory from storage', err);
  }
  return DEFAULT_USERS;
};

export const stripFrontendUserPassword = (u: User): User => {
  const { password: _password, ...safe } = u;
  return safe;
};

export const saveStoredUsers = (users: User[]): void => {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = users
      .filter(u => !PURGED_DEMO_NAMES.has((u.name || '').trim().toLowerCase()))
      .map(stripFrontendUserPassword);
    localStorage.setItem(USER_DIRECTORY_KEY, JSON.stringify(cleaned));
    window.dispatchEvent(new Event('tedos_users_updated'));
  } catch (err) {
    console.error('Failed to save users to storage', err);
  }
};

/**
 * Fetch authoritative user list from central server (/api/users)
 * This enables cross-device and cross-laptop synchronization of user accounts, credentials, and IDs.
 */
export const syncUsersWithServer = async (): Promise<User[]> => {
  try {
    const res = await fetch('/api/users');
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.users) && data.users.length > 0) {
        const srvUsers: User[] = data.users;
        saveStoredUsers(srvUsers);
        return srvUsers;
      }
    }
  } catch (err) {
    console.warn('[userDirectory] Background /api/users sync warning:', err);
  }
  return loadStoredUsers();
};

/**
 * Persists user update to backend server (/api/users/:id)
 */
export const persistUserToServer = async (user: User): Promise<User | null> => {
  try {
    const targetId = encodeURIComponent(user.id || user.employeeId);
    const res = await fetch(`/api/users/${targetId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    if (res.ok) {
      const data = await res.json();
      return data?.user || user;
    }
    const postRes = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    if (postRes.ok) {
      return user;
    }
  } catch (e) {
    console.warn('[userDirectory] Failed to persist user to server:', e);
  }
  return null;
};

/**
 * Synchronizes Support Executive accounts & their assigned clients directly from the Google Sheet (`Support_Clients`).
 * Ensures that whoever is assigned in the Google Sheet is present in the software with their exact assigned clients!
 */
export const syncUsersFromGoogleSheetClients = (sheetClients: SupportClient[]): User[] => {
  const currentUsers = loadStoredUsers();
  if (!sheetClients || sheetClients.length === 0) return currentUsers;

  // Map of lowercase executive name -> list of assigned client IDs from Google Sheet
  const execClientMap = new Map<string, { displayName: string; clientIds: Set<string> }>();

  sheetClients.forEach(client => {
    const rawExec = (client.assignedSupport || client.assignedExecutive || '').trim();
    if (!rawExec || rawExec.toLowerCase() === 'unassigned') return;
    if (PURGED_DEMO_NAMES.has(rawExec.toLowerCase())) return;

    const key = rawExec.toLowerCase();
    if (!execClientMap.has(key)) {
      execClientMap.set(key, { displayName: rawExec, clientIds: new Set<string>() });
    }
    execClientMap.get(key)!.clientIds.add(client.id);
    if (client.teId) {
      execClientMap.get(key)!.clientIds.add(client.teId);
    }
  });

  const updatedUsers = [...currentUsers];
  let nextIndex = updatedUsers.length + 101;

  execClientMap.forEach(({ displayName, clientIds }, lowerKey) => {
    const firstToken = lowerKey.split(' ')[0];
    const existingIdx = updatedUsers.findIndex(u => {
      const uLower = (u.name || '').trim().toLowerCase();
      return (
        uLower === lowerKey ||
        uLower.split(' ')[0] === firstToken
      );
    });

    const sheetClientIdArray = Array.from(clientIds);

    if (existingIdx >= 0) {
      const existing = updatedUsers[existingIdx];
      const mergedClients = Array.from(new Set([...(existing.assignedClients || []), ...sheetClientIdArray]));
      updatedUsers[existingIdx] = {
        ...existing,
        assignedClients: mergedClients
      };
    }
    // Per user instruction: Do NOT automatically create random new employees from sheet.
    // The admin will add new employees manually via User Management when they join.
  });

  saveStoredUsers(updatedUsers);
  return updatedUsers;
};

export const syncSupportTeamFromClients = syncUsersFromGoogleSheetClients;

/**
 * Legacy sync wrapper retained for API compatibility; real password verification
 * happens strictly server-side via POST /api/auth/login so passwords never exist in frontend state.
 */
export const authenticateUser = (
  _identifier: string,
  _pass: string
): { success: boolean; user?: User; error?: { en: string; ur: string } } => {
  return {
    success: false,
    error: {
      en: 'Please sign in via the secure server authentication service.',
      ur: 'برائے مہربانی سرور کے ذریعے محفوظ لاگ ان کریں۔'
    }
  };
};

/**
 * Authoritative Server Login — validates credentials strictly on Express backend (/api/auth/login)
 * and strips passwords from all client state & localStorage.
 */
export const serverLogin = async (
  identifier: string,
  pass: string
): Promise<{ success: boolean; user?: User; error?: { en: string; ur: string } }> => {
  const cleanId = (identifier || '').trim();
  const cleanPass = (pass || '').trim();
  if (!cleanId || !cleanPass) {
    return {
      success: false,
      error: {
        en: 'Please enter both User ID/Email and Password.',
        ur: 'برائے مہربانی یوزر آئی ڈی / ای میل اور پاس ورڈ دونوں درج کریں۔'
      }
    };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: cleanId, password: cleanPass }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const data = await res.json();
    if (res.ok && data.success && data.user) {
      const safeUser = stripFrontendUserPassword(data.user);
      const local = loadStoredUsers();
      const exists = local.some(u => u.id === safeUser.id || u.employeeId === safeUser.employeeId);
      const updated = exists
        ? local.map(u => (u.id === safeUser.id || u.employeeId === safeUser.employeeId ? { ...u, ...safeUser } : u))
        : [...local, safeUser];
      saveStoredUsers(updated);
      return { success: true, user: safeUser };
    }

    if (data && data.error) {
      return { success: false, error: data.error };
    }
  } catch (err) {
    console.warn('[userDirectory] Server login request failed:', err);
  }

  return {
    success: false,
    error: {
      en: 'Unable to verify credentials with server. Please check connection and try again.',
      ur: 'سرور سے رابطہ نہیں ہو سکا۔ برائے مہربانی دوبارہ کوشش کریں۔'
    }
  };
};
