// Simple localStorage-backed DB for demo purposes
import type { RetailerApplication, User, Retailer } from '../types';

const USERS_KEY = 'umeed_users_v1';
const APPLICATIONS_KEY = 'umeed_retailer_applications_v1';
const CITIZEN_APPLICATIONS_KEY = 'umeed_citizen_applications_v1';
const CITIZENS_KEY = 'umeed_citizens_v1';
const TRANSACTIONS_KEY = 'umeed_transactions_v1';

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
  if (transactions.length === 0) {
    transactions.push(
      { id: 'tx-demo-1', citizen: 'Ahmed Ali', retailer: 'Demo Store', items: 'Wheat 10kg, Rice 5kg', amount: 2500, subsidy: 800, date: '2025-09-25', status: 'success' },
      { id: 'tx-demo-2', citizen: 'Fatima Khan', retailer: 'Demo Store', items: 'Oil 2L, Sugar 3kg', amount: 1800, subsidy: 540, date: '2025-09-25', status: 'success' }
    );
  }
  writeJson(APPLICATIONS_KEY, apps);
  writeJson(CITIZEN_APPLICATIONS_KEY, citizenApps);
  writeJson(CITIZENS_KEY, citizens);
  writeJson(TRANSACTIONS_KEY, transactions);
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
    const password = Math.random().toString(36).slice(-8);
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
      isVerified: true,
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
      status: (app as any).status || 'pending',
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
    const { user, password } = this.createRetailerByAdmin({
      email: app.email,
      name: app.applicantName,
      storeName: app.storeName,
      storeAddress: app.storeAddress,
      licenseNumber: app.licenseNumber,
      location: app.location
    } as any);

    return { application: app, credentials: { email: user.email, password } };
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
