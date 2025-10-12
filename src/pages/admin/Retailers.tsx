import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Check, 
  X, 
  Eye, 
  QrCode,
  MapPin,
  Phone,
  Mail,
  Store as StoreIcon,
  Calendar,
  Users
} from 'lucide-react';
import { Button, Card, CardBody, Badge, Input } from '../../components/ui';
import QRCodeGenerator from '../../components/admin/QRCodeGenerator';
import type { Retailer, RetailerApplication } from '../../types';
import supabase from '../../lib/supabaseClient';
import ApplicationReviewModal from '../../components/admin/ApplicationReviewModal';
import AllocateFundsModal from '../../components/admin/AllocateFundsModal';
import CredentialsModal from '../../components/admin/CredentialsModal';
import { useToast } from '../../components/ui/ToastProvider';
import { useAuthStore } from '../../store/authStore';

const AdminRetailersPage: React.FC = () => {
  const { show } = useToast();
  const { user: currentUser } = useAuthStore();
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  // submission/loading state removed (unused)

  const [retailers, setRetailers] = useState<Retailer[]>([]);
 

  const [pendingApplications, setPendingApplications] = useState<RetailerApplication[]>([]);
  const [activeApplication, setActiveApplication] = useState<RetailerApplication | null>(null);
  const [selectedRetailer, setSelectedRetailer] = useState<Retailer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [credsOpen, setCredsOpen] = useState(false);
  const [lastCreds, setLastCreds] = useState<{ email?: string; password?: string } | null>(null);

  useEffect(() => {
    // Try to show cached data immediately
    const loadCache = () => {
      try {
        const r = localStorage.getItem('umeed_retailers_cache');
        const p = localStorage.getItem('umeed_pending_apps_cache');
        if (r) setRetailers(JSON.parse(r));
        if (p) setPendingApplications(JSON.parse(p));
      } catch (e) { /* ignore */ }
    };

    const saveCache = (ret: any[], apps: any[]) => {
      try {
        localStorage.setItem('umeed_retailers_cache', JSON.stringify(ret || []));
        localStorage.setItem('umeed_pending_apps_cache', JSON.stringify(apps || []));
      } catch (e) { /* ignore */ }
    };

    loadCache();

    let channel: any = null;
    const fetchFromSupabase = async () => {
      try {
        const { data: rows, error } = await supabase.from('profiles').select('*').eq('role', 'retailer');
        if (error) throw error;
        const all = Array.isArray(rows) ? rows : [];

        const apps = all.filter((p: any) => (p.application_status || 'pending') !== 'approved').map((p: any) => ({
          id: p.id,
          applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
          email: p.email || '',
          phone: p.phone || '',
          cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
          storeName: (p.metadata && p.metadata.storeName) || p.full_name || '',
          storeAddress: (p.metadata && p.metadata.storeAddress) || '',
          licenseNumber: (p.metadata && p.metadata.licenseNumber) || '',
          documents: p.documents || (p.metadata && p.metadata.documents) || { cnicCopy: '', licenseCopy: '', storePictures: [] },
          password: undefined,
          location: (p.metadata && p.metadata.location) || { latitude: 0, longitude: 0 },
          isActive: !!p.is_active,
          status: (p.application_status as any) || 'pending',
          appliedAt: p.created_at || new Date().toISOString(),
          reviewedBy: p.metadata?.reviewedBy,
          reviewedAt: p.metadata?.reviewedAt,
          rejectionReason: p.metadata?.rejectionReason,
          metadata: p.metadata || {}
        } as RetailerApplication));

        const approved = all.filter((p: any) => (p.application_status || '') === 'approved').map((p: any) => ({
          id: p.id,
          name: p.full_name || '',
          email: p.email || '',
          phone: p.phone || '',
          storeName: (p.metadata && p.metadata.storeName) || '',
          storeAddress: (p.metadata && p.metadata.storeAddress) || '',
          licenseNumber: (p.metadata && p.metadata.licenseNumber) || '',
          isVerified: !!p.is_active || !!p.metadata?.isVerified,
          approvedBy: p.metadata?.approvedBy,
          approvedAt: p.metadata?.approvedAt,
          location: p.metadata?.location || { latitude: 0, longitude: 0 }
        } as Retailer));

        setPendingApplications(apps);
        setRetailers(approved);
        saveCache(approved, apps);
      } catch (err) {
        console.error('Error fetching from Supabase:', err);
      } finally {
        // finished
      }
    };

    fetchFromSupabase();

    // subscribe to realtime changes for profiles table to update lists immediately
    try {
      channel = supabase.channel('public:profiles').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        // re-fetch lists when any change occurs
        fetchFromSupabase();
      }).subscribe();
    } catch (e) {
      // ignore if realtime not available
    }

    return () => {
      try { if (channel && channel.unsubscribe) channel.unsubscribe(); } catch (e) { /* ignore */ }
    };
  }, []);

  const onAllocated = async () => {
    // refresh lists after allocation
    if (supabase) {
      // re-run the Supabase fetch logic
      try {
        const { data: rows } = await supabase.from('profiles').select('*').eq('role', 'retailer');
        const all = Array.isArray(rows) ? rows : [];
        const apps = all.filter((p: any) => (p.application_status || 'pending') !== 'approved').map((p: any) => ({
          id: p.id,
          applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
          email: p.email || '',
          phone: p.phone || '',
          cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
          storeName: (p.metadata && p.metadata.storeName) || p.full_name || '',
          storeAddress: (p.metadata && p.metadata.storeAddress) || '',
          licenseNumber: (p.metadata && p.metadata.licenseNumber) || '',
          documents: (p.metadata && p.metadata.documents) || { cnicCopy: '', licenseCopy: '', storePictures: [] },
          password: undefined,
          location: (p.metadata && p.metadata.location) || { latitude: 0, longitude: 0 },
          isActive: !!p.is_active,
          status: (p.application_status as any) || 'pending',
          appliedAt: p.created_at || new Date().toISOString(),
          reviewedBy: p.metadata?.reviewedBy,
          reviewedAt: p.metadata?.reviewedAt,
          rejectionReason: p.metadata?.rejectionReason,
          metadata: p.metadata || {}
        } as RetailerApplication));
        const approved = all.filter((p: any) => (p.application_status || '') === 'approved').map((p: any) => ({
          id: p.id,
          name: p.full_name || '',
          email: p.email || '',
          phone: p.phone || '',
          storeName: (p.metadata && p.metadata.storeName) || '',
          storeAddress: (p.metadata && p.metadata.storeAddress) || '',
          licenseNumber: (p.metadata && p.metadata.licenseNumber) || '',
          isVerified: !!p.is_active || !!p.metadata?.isVerified,
          approvedBy: p.metadata?.approvedBy,
          approvedAt: p.metadata?.approvedAt,
          location: p.metadata?.location || { latitude: 0, longitude: 0 }
        } as Retailer));
        setPendingApplications(apps);
        setRetailers(approved);
        return;
      } catch (e) {
        console.error('Error refreshing from Supabase after allocation', e);
      }
    }

    // fallback: no local demo data supported in this build
    setRetailers([]);
    setPendingApplications([]);
  };

  const openAllocate = (retailer: Retailer) => {
    setSelectedRetailer(retailer);
    setModalOpen(true);
  };

  // Registration is handled via the public route /register/retailer. Admin should not register retailers here.

  const handleApproveApplication = async (applicationId: string) => {
    try {
      // Use Supabase to update profiles if possible
      if (supabase) {
        // Find profile/application by id (applicationId is expected to be profiles.id when created via admin)
        const { data: existing, error: findErr } = await supabase.from('profiles').select('*').eq('id', applicationId).single();
        if (findErr || !existing) {
          // If Supabase is not available or update failed above, inform the admin
          show('Unable to approve via Supabase. Ensure your Supabase configuration and RLS policies allow updates.', 'error');
          return;
        }

        // Prepare metadata updates (approved/reviewed info)
        const adminEmail = (currentUser && (currentUser as any).email) || 'admin';
        const now = new Date().toISOString();

        // If there is no password_hash, generate a temporary password, hash it and store it so admin can share credentials
        let generatedPassword: string | null = null;
        let passwordHash: string | null = (existing as any).password_hash || null;
        if (!passwordHash) {
          // generate a 12-character random password
          const rand = new Uint8Array(12);
          crypto.getRandomValues(rand);
          generatedPassword = Array.from(rand).map(b => (b % 36).toString(36)).join('') + 'A1!';
          try {
            const enc = new TextEncoder();
            const buf = enc.encode(generatedPassword);
            const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
            passwordHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
          } catch (e) {
            console.warn('Password hashing failed', e);
            passwordHash = null;
          }
        }

        const newMetadata = { ...((existing as any).metadata || {}), approvedBy: adminEmail, approvedAt: now, reviewedBy: adminEmail, reviewedAt: now };

        const updatePayload: any = { application_status: 'approved', is_active: true, metadata: newMetadata };
        if (passwordHash) updatePayload.password_hash = passwordHash;

        const { error: updErr } = await supabase.from('profiles').update(updatePayload).eq('id', applicationId);
        if (updErr) throw updErr;

        // Refresh lists from Supabase
        const { data: apps } = await supabase.from('profiles').select('*').eq('application_status', 'pending');
        setPendingApplications(Array.isArray(apps) ? (apps as any) : []);

        const { data: users } = await supabase.from('profiles').select('*').eq('role', 'retailer');
        setRetailers(Array.isArray(users) ? users.map(u => ({ ...u } as Retailer)) : []);

        // If we generated a password, surface it to admin so it can be shared securely
        if (generatedPassword) {
          setLastCreds({ email: (existing as any).email, password: generatedPassword });
          setCredsOpen(true);
        }
        show('Application approved', 'success');
        return;
      }

      // Local fallback
      show('Unable to approve application locally. This app no longer supports local demo fallback.', 'error');
    } catch (error) {
      console.error('Error approving application:', error);
    }
  };

  const handleRejectApplication = async (applicationId: string, reason?: string) => {
    try {
      if (supabase) {
        // fetch existing metadata to merge
        const { data: existing, error: findErr } = await supabase.from('profiles').select('*').eq('id', applicationId).single();
        if (findErr || !existing) throw findErr || new Error('Profile not found');
        const adminEmail = (currentUser && (currentUser as any).email) || 'admin';
        const now = new Date().toISOString();
        const newMeta = { ...((existing as any).metadata || {}), rejectionReason: reason, reviewedBy: adminEmail, reviewedAt: now };
        const { error } = await supabase.from('profiles').update({ application_status: 'rejected', is_active: false, metadata: newMeta }).eq('id', applicationId);
        if (error) throw error;
        const { data: apps } = await supabase.from('profiles').select('*').eq('application_status', 'pending');
        setPendingApplications(Array.isArray(apps) ? (apps as any) : []);
        show('Application rejected', 'info');
        return;
      }

      show('Unable to reject application locally. This app no longer supports local demo fallback.', 'error');
    } catch (error) {
      console.error('Error rejecting application:', error);
    }
  };

  const handleBulkApprove = async () => {
    if (selectedApps.length === 0) { show('No applications selected', 'info'); return; }
    if (supabase) {
      const adminEmail = (currentUser && (currentUser as any).email) || 'admin';
      const now = new Date().toISOString();
      for (const id of selectedApps) {
        try {
          // update approved status and add approver metadata
          const { data: existing } = await supabase.from('profiles').select('metadata').eq('id', id).single();
          const newMeta = { ...((existing as any)?.metadata || {}), approvedBy: adminEmail, approvedAt: now, reviewedBy: adminEmail, reviewedAt: now };
          const { error } = await supabase.from('profiles').update({ application_status: 'approved', is_active: true, metadata: newMeta }).eq('id', id);
          if (error) console.error('Bulk approve error for', id, error);
        } catch (e) {
          console.error('Bulk approve exception for', id, e);
        }
      }
      // refresh lists
      const { data: rows } = await supabase.from('profiles').select('*').eq('role', 'retailer');
      const all = Array.isArray(rows) ? rows : [];
      setPendingApplications(all.filter((p: any) => (p.application_status || '') !== 'approved').map((p: any) => ({
        id: p.id,
        applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
        email: p.email || '',
        phone: p.phone || '',
        cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
        storeName: p.metadata?.storeName || p.full_name || '',
        storeAddress: p.metadata?.storeAddress || '',
        licenseNumber: p.metadata?.licenseNumber || '',
        documents: p.metadata?.documents || { cnicCopy: '', licenseCopy: '', storePictures: [] },
        password: undefined,
        location: p.metadata?.location || { latitude: 0, longitude: 0 },
        isActive: !!p.is_active,
        status: p.application_status || 'pending',
        appliedAt: p.created_at || new Date().toISOString(),
        metadata: p.metadata || {}
      } as RetailerApplication)));
      setRetailers(all.filter((p: any) => (p.application_status || '') === 'approved').map((p: any) => ({
        id: p.id,
        name: p.full_name || '',
        email: p.email || '',
        phone: p.phone || '',
        storeName: p.metadata?.storeName || '',
        storeAddress: p.metadata?.storeAddress || '',
        licenseNumber: p.metadata?.licenseNumber || '',
        isVerified: !!p.is_active || !!p.metadata?.isVerified,
        approvedBy: p.metadata?.approvedBy,
        approvedAt: p.metadata?.approvedAt,
        location: p.metadata?.location || { latitude: 0, longitude: 0 }
      } as Retailer)));
      setSelectedApps([]);
      show('Selected applications approved', 'success');
      return;
    }

    show('Bulk approve requires Supabase. This app no longer supports local demo fallback.', 'error');
    setSelectedApps([]);
  };

  const handleBulkReject = async () => {
    if (selectedApps.length === 0) { show('No applications selected', 'info'); return; }
    if (supabase) {
      for (const id of selectedApps) {
        const { error } = await supabase.from('profiles').update({ application_status: 'rejected', is_active: false }).eq('id', id);
        if (error) console.error('Bulk reject error for', id, error);
      }
      const { data: rows } = await supabase.from('profiles').select('*').eq('role', 'retailer');
      const all = Array.isArray(rows) ? rows : [];
      setPendingApplications(all.filter((p: any) => (p.application_status || '') !== 'approved').map((p: any) => ({
        id: p.id,
        applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
        email: p.email || '',
        phone: p.phone || '',
        cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
        storeName: p.metadata?.storeName || p.full_name || '',
        storeAddress: p.metadata?.storeAddress || '',
        licenseNumber: p.metadata?.licenseNumber || '',
        documents: p.metadata?.documents || { cnicCopy: '', licenseCopy: '', storePictures: [] },
        password: undefined,
        location: p.metadata?.location || { latitude: 0, longitude: 0 },
        isActive: !!p.is_active,
        status: p.application_status || 'pending',
        appliedAt: p.created_at || new Date().toISOString(),
        metadata: p.metadata || {}
      } as RetailerApplication)));
      setSelectedApps([]);
      show('Selected applications rejected', 'info');
      return;
    }

    show('Bulk reject requires Supabase. This app no longer supports local demo fallback.', 'error');
    setSelectedApps([]);
  };

  const handleUndoApprove = async (applicationId: string) => {
    if (supabase) {
      const { error } = await supabase.from('profiles').update({ application_status: 'pending', is_active: false }).eq('id', applicationId);
      if (error) { console.error('Undo approve error', error); return; }
      const { data: rows } = await supabase.from('profiles').select('*').eq('role', 'retailer');
      const all = Array.isArray(rows) ? rows : [];
      setPendingApplications(all.filter((p: any) => (p.application_status || '') !== 'approved').map((p: any) => ({
        id: p.id,
        applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
        email: p.email || '',
        phone: p.phone || '',
        cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
        storeName: p.metadata?.storeName || p.full_name || '',
        storeAddress: p.metadata?.storeAddress || '',
        licenseNumber: p.metadata?.licenseNumber || '',
        documents: p.metadata?.documents || { cnicCopy: '', licenseCopy: '', storePictures: [] },
        password: undefined,
        location: p.metadata?.location || { latitude: 0, longitude: 0 },
        isActive: !!p.is_active,
        status: p.application_status || 'pending',
        appliedAt: p.created_at || new Date().toISOString(),
        metadata: p.metadata || {}
      } as RetailerApplication)));
      show('Approval reverted', 'info');
      return;
    }

    show('Undo approve requires Supabase. This app no longer supports local demo fallback.', 'info');
  };

  const handleUndoReject = async (applicationId: string) => {
    if (supabase) {
      const { error } = await supabase.from('profiles').update({ application_status: 'pending' }).eq('id', applicationId);
      if (error) { console.error('Undo reject error', error); return; }
      const { data: rows } = await supabase.from('profiles').select('*').eq('role', 'retailer');
      const all = Array.isArray(rows) ? rows : [];
      setPendingApplications(all.filter((p: any) => (p.application_status || '') !== 'approved').map((p: any) => ({
        id: p.id,
        applicantName: p.full_name || (p.metadata && p.metadata.applicantName) || '',
        email: p.email || '',
        phone: p.phone || '',
        cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
        storeName: p.metadata?.storeName || p.full_name || '',
        storeAddress: p.metadata?.storeAddress || '',
        licenseNumber: p.metadata?.licenseNumber || '',
        documents: p.metadata?.documents || { cnicCopy: '', licenseCopy: '', storePictures: [] },
        password: undefined,
        location: p.metadata?.location || { latitude: 0, longitude: 0 },
        isActive: !!p.is_active,
        status: p.application_status || 'pending',
        appliedAt: p.created_at || new Date().toISOString(),
        metadata: p.metadata || {}
      } as RetailerApplication)));
      show('Rejection reverted', 'info');
      return;
    }

    // No local demo fallback available; inform admin to use Supabase/admin console if needed
    show('Rejection revert is only available via Supabase/admin console in this build.', 'info');
  };

  const q = (searchTerm || '').toLowerCase();

  const filteredRetailers = retailers.filter(retailer => {
    const store = (retailer.storeName || '').toString().toLowerCase();
    const name = (retailer.name || '').toString().toLowerCase();
    const email = (retailer.email || '').toString().toLowerCase();
    return store.includes(q) || name.includes(q) || email.includes(q);
  });

  const filteredApplications = pendingApplications.filter(app => {
    const store = (app.storeName || '').toString().toLowerCase();
    const applicant = (app.applicantName || '').toString().toLowerCase();
    const email = (app.email || '').toString().toLowerCase();
    return store.includes(q) || applicant.includes(q) || email.includes(q);
  });

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Retailer Management</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage partner retailers and their applications
            </p>
          </div>
          
          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={() => setShowQRGenerator(true)}
            >
              <QrCode className="h-4 w-4 mr-2" />
              Generate QR Code
            </Button>
            {/* Registration moved to public route /register/retailer */}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <StoreIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Retailers</p>
                <p className="text-2xl font-semibold text-gray-900">{retailers.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Applications</p>
                <p className="text-2xl font-semibold text-gray-900">{pendingApplications.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified Retailers</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {retailers.filter(r => r.isVerified).length}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MapPin className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Coverage Areas</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {new Set(retailers.map(r => ((r.storeAddress ?? '') + '').toString().split(',').slice(-1)[0].trim())).size}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="mb-6">
        <CardBody className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search retailers or applications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4 text-gray-400" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Pending Applications Section */}
      {/* Pending Applications */}
  {( ([ 'all', 'pending' ] as const) as any).includes(filterStatus) && filteredApplications.filter(a => a.status === 'pending').length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Pending Applications</h2>
          <div className="grid gap-6">
            {filteredApplications.filter(a => a.status === 'pending').map((application) => (
              <Card key={application.id} className="border-yellow-200 bg-yellow-50/30">
                <CardBody className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                            <StoreIcon className="h-6 w-6 text-yellow-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {application.storeName}
                          </h3>
                          <p className="text-sm text-gray-600">by {application.applicantName}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {application.email}
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-gray-400" />
                          {application.phone}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          {application.storeAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-4">
                              <Badge variant="warning">Pending</Badge>
                              <input type="checkbox" className="ml-2" checked={selectedApps.includes(application.id)} onChange={(e) => {
                                setSelectedApps(prev => e.target.checked ? [...prev, application.id] : prev.filter(id => id !== application.id));
                              }} />
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveApplication(application)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="success" size="sm" onClick={() => handleApproveApplication(application.id)}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => handleRejectApplication(application.id)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={handleBulkApprove}>Bulk Approve</Button>
            <Button variant="danger" onClick={handleBulkReject}>Bulk Reject</Button>
            {selectedApps.length > 0 && <div className="text-sm text-gray-500 self-center">{selectedApps.length} selected</div>}
          </div>
        </div>
      )}

      {/* Rejected Applications */}
  {( ([ 'all', 'rejected' ] as const) as any).includes(filterStatus) && filteredApplications.filter(a => a.status === 'rejected').length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Rejected Applications</h2>
          <div className="grid gap-6">
            {filteredApplications.filter(a => a.status === 'rejected').map((application) => (
              <Card key={application.id} className="border-red-200 bg-red-50/30">
                <CardBody className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                            <StoreIcon className="h-6 w-6 text-red-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {application.storeName}
                          </h3>
                          <p className="text-sm text-gray-600">by {application.applicantName}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {application.email}
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-gray-400" />
                          {application.phone}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          {application.storeAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-4">
                      <Badge variant="danger">Rejected</Badge>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveApplication(application)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleUndoReject(application.id)}>Undo Reject</Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active Retailers Section */}
      {(filterStatus === 'all' || filterStatus === 'approved') && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Active Retailers</h2>
          <div className="grid gap-6">
            {filteredRetailers.map((retailer) => (
              <Card key={retailer.id}>
                <CardBody className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                            <StoreIcon className="h-6 w-6 text-green-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {retailer.storeName}
                          </h3>
                          <p className="text-sm text-gray-600">by {retailer.name}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.email}
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.phone}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.storeAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-4">
                      <Badge variant={retailer.isVerified ? 'success' : 'warning'}>
                        {retailer.isVerified ? 'Verified' : 'Unverified'}
                      </Badge>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => openAllocate(retailer)}>
                          Allocate
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {/* Registration handled via public route; admin no longer registers retailers here */}

      {showQRGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowQRGenerator(false)}
              className="absolute -top-2 -right-2 z-10 h-8 w-8 p-0 bg-white shadow-lg rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
            <QRCodeGenerator />
          </div>
        </div>
      )}

      {/* Application Review Modal */}
      {activeApplication && (
        <ApplicationReviewModal
          application={activeApplication}
          onClose={() => setActiveApplication(null)}
          onApprove={async (id: string) => { await handleApproveApplication(id); }}
          onReject={async (id: string, reason?: string) => { await handleRejectApplication(id, reason); }}
        />
      )}

      {selectedRetailer && (
        <AllocateFundsModal
          open={modalOpen}
          retailer={selectedRetailer}
          onClose={() => setModalOpen(false)}
          onAllocated={onAllocated}
        />
      )}
      {lastCreds && (
        <>
          <CredentialsModal open={credsOpen} email={lastCreds.email} password={lastCreds.password} onClose={() => { setCredsOpen(false); setLastCreds(null); }} />
          <div className="fixed bottom-6 right-6 z-50">
            <Button onClick={async () => {
              if (!lastCreds?.email) { show('No recent credentials available', 'info'); return; }
              try {
                const { data: rows, error } = await supabase.from('profiles').select('*').eq('email', lastCreds.email).eq('application_status', 'approved').order('created_at', { ascending: false }).limit(1);
                if (error) throw error;
                const app = Array.isArray(rows) && rows.length ? rows[0] : null;
                if (!app) { show('No recent approved application found to undo', 'info'); return; }
                handleUndoApprove(app.id);
              } catch (e) {
                console.error('Error looking up last approved application', e);
                show('Error finding application to undo. See console for details.', 'error');
              }
            }} className="bg-yellow-500 text-white">Undo Last Approve</Button>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminRetailersPage;