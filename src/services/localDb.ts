// Simple localStorage-backed DB for demo purposes
import type { RetailerApplication, User, Retailer } from '../types';

const USERS_KEY = 'umeed_users_v1';
const APPLICATIONS_KEY = 'umeed_retailer_applications_v1';
const CITIZEN_APPLICATIONS_KEY = 'umeed_citizen_applications_v1';
const CITIZENS_KEY = 'umeed_citizens_v1';
const TRANSACTIONS_KEY = 'umeed_transactions_v1';
const ALLOCATIONS_KEY = 'umeed_retailer_allocations_v1';

type StoredUser = User & { password?: string };

const readJson = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    console.error('localDb read error', err);
    return null;
  }
};

const writeJson = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('localDb write error', err);
  }
};

const seedDefaults = () => {
  const users = readJson<StoredUser[]>(USERS_KEY) || [];
  if (!users.find(u => u.email === 'admin@umeed.com')) {
    users.push({
      id: 'admin-1',
      email: 'admin@umeed.com',
      name: 'Super Admin',
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      password: 'password'
    } as StoredUser);
  }

  if (!users.find(u => u.email === 'retailer@umeed.com')) {
    users.push({
      id: 'retailer-demo-1',
      email: 'retailer@umeed.com',
      name: 'Demo Retailer',
      role: 'retailer',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      password: 'password',
      // retailer fields (cast)
      storeName: 'Demo Store',
      storeAddress: 'Demo Address',
      licenseNumber: 'LIC-DEMO',
      isVerified: true,
      location: { latitude: 0, longitude: 0 }
    } as unknown as StoredUser);
  }

  if (!users.find(u => u.email === 'citizen@umeed.com')) {
    users.push({
      id: 'citizen-demo-1',
      email: 'citizen@umeed.com',
      name: 'Demo Citizen',
      role: 'citizen',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      password: 'password'
    } as StoredUser);
  }

  writeJson(USERS_KEY, users);

  const apps = readJson<RetailerApplication[]>(APPLICATIONS_KEY) || [];
  const citizenApps = readJson<any[]>(CITIZEN_APPLICATIONS_KEY) || [];
  const citizens = readJson<any[]>(CITIZENS_KEY) || [];
  const transactions = readJson<any[]>(TRANSACTIONS_KEY) || [];
  const allocations = readJson<any[]>(ALLOCATIONS_KEY) || [];
  if (transactions.length === 0) {
    transactions.push(
      { id: 'tx-demo-1', citizen: 'Ahmed Ali', retailer: 'Demo Store', items: 'Wheat 10kg, Rice 5kg', amount: 2500, subsidy: 800, date: '2025-09-25', status: 'success' },
      { id: 'tx-demo-2', citizen: 'Fatima Khan', retailer: 'Demo Store', items: 'Oil 2L, Sugar 3kg', amount: 1800, subsidy: 540, date: '2025-09-25', status: 'success' }
    );
  }
  // Seed a demo allocation for the demo retailer user
  if (!allocations.find(a => a.retailerId === 'retailer-demo-1')) {
    allocations.push({
      id: 'alloc-demo-1',
      retailerId: 'retailer-demo-1',
      allocatedBy: 'admin-1',
      amount: 50000,
      remaining_amount: 50000,
      currency: 'PKR',
      period_year: 2025,
      period_month: 9,
      start_at: new Date().toISOString(),
      end_at: null,
      note: 'Demo allocation',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_active: true
    });
  }
  writeJson(APPLICATIONS_KEY, apps);
  writeJson(CITIZEN_APPLICATIONS_KEY, citizenApps);
  writeJson(CITIZENS_KEY, citizens);
  writeJson(TRANSACTIONS_KEY, transactions);
  writeJson(ALLOCATIONS_KEY, allocations);
};

seedDefaults();

export const localDb = {
  getUsers(): StoredUser[] {
    return readJson<StoredUser[]>(USERS_KEY) || [];
  },

  getUserByEmail(email: string): StoredUser | undefined {
    return this.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  getUserByEmailAndPassword(email: string, password: string): StoredUser | undefined {
    return this.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  },

  saveUser(user: StoredUser) {
    const users = this.getUsers();
    const idx = users.findIndex(u => u.id === user.id || u.email.toLowerCase() === user.email.toLowerCase());
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...user };
    } else {
      users.push(user);
    }
    writeJson(USERS_KEY, users);
    return user;
  },

  createRetailerByAdmin(data: Partial<Retailer> & { email: string; name?: string }) {
    const id = 'retailer-' + Date.now();
    // Use provided password if available (applicant-specified), otherwise generate one
    const password = (data as any).password || Math.random().toString(36).slice(-8);
    const user: StoredUser = {
      id,
      email: data.email,
      name: data.name || data.email.split('@')[0],
      role: 'retailer',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      password,
      storeName: (data as any).storeName || 'Store',
      storeAddress: (data as any).storeAddress || '',
      licenseNumber: (data as any).licenseNumber || '',
      // Default to not verified unless caller explicitly requests verification
      isVerified: (data as any).isVerified ?? false,
      location: (data as any).location || { latitude: 0, longitude: 0 }
    } as StoredUser;
    this.saveUser(user);
    return { user, password };
  },

  // Applications
  getRetailerApplications(): RetailerApplication[] {
    return readJson<RetailerApplication[]>(APPLICATIONS_KEY) || [];
  },

  addRetailerApplication(app: Partial<RetailerApplication> & { email: string; applicantName: string }) {
    const applications = this.getRetailerApplications();
    const newApp: RetailerApplication = {
      id: 'app-' + Date.now(),
      applicantName: app.applicantName,
      email: app.email,
      phone: app.phone || '',
      cnic: app.cnic || '',
      storeName: app.storeName || '',
      storeAddress: app.storeAddress || '',
      licenseNumber: app.licenseNumber || '',
      documents: app.documents || { cnicCopy: '', licenseCopy: '', storePictures: [] },
      location: app.location || { latitude: 0, longitude: 0 },
      // Ensure applications default to 'pending' and preserve any applicant-supplied password
      status: (app as any).status || 'pending',
      password: (app as any).password || undefined,
      // pending applications are not active users
      isActive: false,
      appliedAt: (app as any).appliedAt || new Date().toISOString(),
    };
    applications.push(newApp);
    writeJson(APPLICATIONS_KEY, applications);
    return newApp;
  },

  approveApplication(applicationId: string) {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    const app = applications[idx];
    app.status = 'approved';
    app.reviewedAt = new Date().toISOString();
    writeJson(APPLICATIONS_KEY, applications);

    // Create retailer account
    // When approving an application, create a verified retailer account
    const { user, password } = this.createRetailerByAdmin({
      email: app.email,
      name: app.applicantName,
      storeName: app.storeName,
      storeAddress: app.storeAddress,
      licenseNumber: app.licenseNumber,
      location: app.location,
      isVerified: true,
      // if the applicant provided a password during application, use it
      password: (app as any).password
    } as any);

    return { application: app, credentials: { email: user.email, password } };
  },

  // Delete a user by email (used for undo of approve in demo)
  deleteUserByEmail(email: string) {
    const users = this.getUsers();
    const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return false;
    users.splice(idx, 1);
    writeJson(USERS_KEY, users);
    return true;
  },

  // Generic application status setter
  setApplicationStatus(applicationId: string, status: 'pending' | 'approved' | 'rejected') {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    applications[idx].status = status;
    applications[idx].reviewedAt = new Date().toISOString();
    if (status !== 'rejected') {
      delete (applications[idx] as any).rejectionReason;
    }
    writeJson(APPLICATIONS_KEY, applications);
    return applications[idx];
  },

  // Revert an approval: delete created retailer user and set application back to pending
  revertApprove(applicationId: string) {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    const app = applications[idx];
    // delete user by email
    this.deleteUserByEmail(app.email);
    app.status = 'pending';
    delete (app as any).reviewedAt;
    writeJson(APPLICATIONS_KEY, applications);
    return app;
  },

  // Revert a rejection: set application back to pending and clear rejection reason
  revertReject(applicationId: string) {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    const app = applications[idx];
    app.status = 'pending';
    delete (app as any).rejectionReason;
    delete (app as any).reviewedAt;
    writeJson(APPLICATIONS_KEY, applications);
    return app;
  },

  // Update an existing retailer application (used when applicant edits after rejection).
  updateRetailerApplication(applicationId: string, data: Partial<any>) {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    const updated = { ...applications[idx], ...data, status: 'pending', updatedAt: new Date().toISOString() };
    // clear review metadata on resubmit
    delete (updated as any).rejectionReason;
    delete (updated as any).reviewedAt;
  applications[idx] = updated as any;
    writeJson(APPLICATIONS_KEY, applications);
    return updated;
  }, 

  rejectApplication(applicationId: string, reason?: string) {
    const applications = this.getRetailerApplications();
    const idx = applications.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    applications[idx].status = 'rejected';
    applications[idx].rejectionReason = reason;
    applications[idx].reviewedAt = new Date().toISOString();
    writeJson(APPLICATIONS_KEY, applications);
    return applications[idx];
  }
  ,

  // Citizen applications (submitted by retailers)
  getCitizenApplications() {
    return readJson<any[]>(CITIZEN_APPLICATIONS_KEY) || [];
  },

  addCitizenApplication(app: { cnic: string; name: string; marriedStatus?: string; phone?: string; address?: string; picture?: string; nicPicture?: string; registeredBy?: string }) {
    const apps = this.getCitizenApplications();
    const newApp = {
      id: 'capp-' + Date.now(),
      cnic: app.cnic,
      name: app.name,
      marriedStatus: app.marriedStatus || 'unknown',
      phone: app.phone || '',
      address: app.address || '',
      picture: app.picture || '',
      nicPicture: app.nicPicture || '',
      registeredBy: app.registeredBy || '',
      status: 'pending',
      appliedAt: new Date().toISOString()
    };
    apps.push(newApp);
    writeJson(CITIZEN_APPLICATIONS_KEY, apps);
    return newApp;
  },

  approveCitizenApplication(applicationId: string) {
    const apps = this.getCitizenApplications();
    const idx = apps.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    const app = apps[idx];
    app.status = 'approved';
    app.reviewedAt = new Date().toISOString();
    writeJson(CITIZEN_APPLICATIONS_KEY, apps);

    // create citizen record
    const citizens = readJson<any[]>(CITIZENS_KEY) || [];
    const citizen = {
      id: 'citizen-' + Date.now(),
      email: `${app.cnic}@local`,
      name: app.name,
      role: 'citizen',
      cnic: app.cnic,
      marriedStatus: app.marriedStatus,
      phone: app.phone,
      address: app.address,
      picture: app.picture,
      nicPicture: app.nicPicture,
      registeredBy: app.registeredBy,
      registeredAt: new Date().toISOString(),
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      subsidyQuota: {
        monthly: 1000,
        used: 0,
        remaining: 1000,
        resetDate: new Date().toISOString()
      }
    };
    citizens.push(citizen);
    writeJson(CITIZENS_KEY, citizens);
    return { application: app, citizen };
  },

  rejectCitizenApplication(applicationId: string, reason?: string) {
    const apps = this.getCitizenApplications();
    const idx = apps.findIndex(a => a.id === applicationId);
    if (idx === -1) return null;
    apps[idx].status = 'rejected';
    apps[idx].rejectionReason = reason;
    apps[idx].reviewedAt = new Date().toISOString();
    writeJson(CITIZEN_APPLICATIONS_KEY, apps);
    return apps[idx];
  },

  // Citizen records
  getCitizens() {
    return readJson<any[]>(CITIZENS_KEY) || [];
  },

  // Allocations
  getAllocations() {
    return readJson<any[]>(ALLOCATIONS_KEY) || [];
  },

  getRetailerAllocations(retailerId: string) {
    return this.getAllocations().filter(a => a.retailerId === retailerId);
  },

  createRetailerAllocation(retailerId: string, payload: any) {
    const allocations = this.getAllocations();
    const newAlloc = {
      id: 'alloc-' + Date.now(),
      retailerId,
      allocatedBy: payload.allocatedBy || 'admin-1',
      amount: Number(payload.amount) || 0,
      remaining_amount: Number(payload.remaining_amount ?? payload.amount) || Number(payload.amount) || 0,
      currency: payload.currency || 'PKR',
      period_year: payload.period_year || null,
      period_month: payload.period_month || null,
      start_at: payload.start_at || new Date().toISOString(),
      end_at: payload.end_at || null,
      note: payload.note || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_active: true
    };
    allocations.push(newAlloc);
    writeJson(ALLOCATIONS_KEY, allocations);
    return newAlloc;
  },

  // Deduct amount from retailer's active allocations (FIFO). Returns true if full amount was deducted, false otherwise.
  deductFromAllocations(retailerId: string, amount: number) {
    if (!retailerId) return false;
    const allocations = this.getAllocations();
    // filter active and not expired allocations
    const now = new Date();
    const active = allocations
      .filter(a => a.retailerId === retailerId && a.is_active && (!a.end_at || new Date(a.end_at) >= now) && (a.remaining_amount || 0) > 0)
      .sort((x, y) => new Date(x.created_at).getTime() - new Date(y.created_at).getTime());

    let remainingToCover = amount;
    for (const a of active) {
      if (remainingToCover <= 0) break;
      const avail = Number(a.remaining_amount || 0);
      const deduct = Math.min(avail, remainingToCover);
      a.remaining_amount = Number((avail - deduct).toFixed(2));
      a.updated_at = new Date().toISOString();
      remainingToCover -= deduct;
    }

    // persist updated allocations
    const updated = allocations.map(orig => {
      const m = active.find(a => a.id === orig.id);
      return m ? m : orig;
    });
    writeJson(ALLOCATIONS_KEY, updated);

    return remainingToCover <= 0;
  },

  findCitizenByCNIC(cnic: string) {
    const citizens = this.getCitizens();
    return citizens.find(c => c.cnic === cnic);
  }
  ,

  updateCitizen(citizenId: string, data: Partial<any>) {
    const citizens = readJson<any[]>(CITIZENS_KEY) || [];
    const idx = citizens.findIndex(c => c.id === citizenId);
    if (idx === -1) return null;
    const updated = { ...citizens[idx], ...data, updatedAt: new Date().toISOString() };
    citizens[idx] = updated;
    writeJson(CITIZENS_KEY, citizens);
    return updated;
  },

  deleteCitizen(citizenId: string) {
    const citizens = readJson<any[]>(CITIZENS_KEY) || [];
    const idx = citizens.findIndex(c => c.id === citizenId);
    if (idx === -1) return false;
    citizens.splice(idx, 1);
    writeJson(CITIZENS_KEY, citizens);
    return true;
  }
,

  // Transactions
  getTransactions() {
    return readJson<any[]>(TRANSACTIONS_KEY) || [];
  },

  addTransaction(tx: { citizen: string; retailer: string; items: string; amount: number; subsidy?: number; date?: string; status?: string }) {
    const transactions = this.getTransactions();
    // Attempt to deduct from retailer allocations first
    const retailerId = tx.retailer; // in demo, retailer id is stored in tx.retailer
    const amount = Number(tx.amount || 0);
    const ok = this.deductFromAllocations(retailerId, amount);
    if (!ok) {
      // insufficient allocation - do not record transaction
      return null;
    }

    const newTx = {
      id: 'tx-' + Date.now(),
      citizen: tx.citizen,
      retailer: tx.retailer,
      items: tx.items,
      amount: tx.amount,
      subsidy: tx.subsidy || 0,
      date: tx.date || new Date().toISOString().slice(0, 10),
      status: tx.status || 'success'
    };
    transactions.unshift(newTx);
    writeJson(TRANSACTIONS_KEY, transactions);
    return newTx;
  }
};

export default localDb;
