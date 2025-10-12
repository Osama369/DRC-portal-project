// User roles in the system
export type UserRole = 'admin' | 'retailer' | 'citizen';

// User interface
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  cnic?: string; // For citizens and retailers
  phone?: string;
  address?: string;
  isActive: boolean;
  // Optional application status for retailer applicants: 'pending' while awaiting review
  applicationStatus?: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

// Admin specific data
export interface Admin extends User {
  role: 'admin';
  permissions: string[];
}

// Retailer/Store owner data  
export interface Retailer extends User {
  role: 'retailer';
  storeName: string;
  storeAddress: string;
  licenseNumber: string;
  isVerified: boolean;
  approvedBy?: string;
  approvedAt?: string;
  location: {
    latitude: number;
    longitude: number;
  };
}

// Citizen data
export interface Citizen extends User {
  role: 'citizen';
  cnic: string;
  familySize: number;
  monthlyIncome?: number;
  registeredBy: string; // Retailer ID
  registeredAt: string;
  subsidyQuota: {
    monthly: number;
    used: number;
    remaining: number;
    resetDate: string;
  };
}

// Subsidy transaction
export interface Transaction {
  id: string;
  citizenId: string;
  retailerId: string;
  amount: number;
  items: TransactionItem[];
  totalValue: number;
  subsidyApplied: number;
  finalAmount: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
  completedAt?: string;
}

// Transaction items
export interface TransactionItem {
  id: string;
  name: string;
  category: 'wheat' | 'rice' | 'oil' | 'sugar' | 'pulses' | 'other';
  quantity: number;
  unit: 'kg' | 'liter' | 'piece';
  pricePerUnit: number;
  subsidyRate: number; // Percentage of subsidy
  totalPrice: number;
  subsidyAmount: number;
}

// Product catalog
export interface Product {
  id: string;
  name: string;
  category: TransactionItem['category'];
  basePrice: number;
  unit: TransactionItem['unit'];
  subsidyRate: number;
  isActive: boolean;
  description?: string;
}

// Store/Retailer application
export interface RetailerApplication {
  id: string;
  applicantName: string;
  email: string;
  phone: string;
  cnic: string;
  storeName: string;
  storeAddress: string;
  licenseNumber: string;
  documents: {
    cnicCopy: string;
    licenseCopy: string;
    storePictures: string[];
  };
  // Optional password provided by the applicant so they can log in to check status
  password?: string;
  location: {
    latitude: number;
    longitude: number;
  };
  // Whether the application corresponds to an active/created user (false for pending)
  isActive?: boolean;
  status: 'pending' | 'approved' | 'rejected';
  appliedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

// Dashboard statistics
export interface DashboardStats {
  totalCitizens: number;
  totalRetailers: number;
  totalTransactions: number;
  totalSubsidyDistributed: number;
  monthlyStats: {
    citizens: number;
    transactions: number;
    subsidyAmount: number;
  };
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Pagination
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

// Auth state
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Form validation
export interface ValidationError {
  field: string;
  message: string;
}

export interface FormState {
  isSubmitting: boolean;
  errors: ValidationError[];
}