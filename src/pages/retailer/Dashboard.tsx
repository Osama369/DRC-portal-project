import React, { useEffect, useState } from 'react';
import { Users, CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
// localDb removed: use Supabase as authoritative source
import { useToast } from '../../components/ui/ToastProvider';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';

const RetailerDashboard: React.FC = () => {
  // Stats (derived from localDb or Supabase where available)
  const [stats, setStats] = useState({
    registeredCitizens: 0,
    monthlyTransactions: 0,
    totalRevenue: 0,
    subsidyProcessed: 0,
    monthlyGrowth: {
      citizens: 0,
      transactions: 0,
      revenue: 0,
    }
  });

    const { user, updateUser } = useAuthStore();
  const [availableAllocation, setAvailableAllocation] = useState<number>(0);
  const [totalAllocated, setTotalAllocated] = useState<number>(0);
  const [citizensCount, setCitizensCount] = useState<number>(0);
  const [recentRegistrationsState, setRecentRegistrationsState] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [appData, setAppData] = useState<any | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const { show } = useToast();

  useEffect(() => {
    const fetchAllocations = async (supaRetailerId: string | null) => {
      if (!supabase || !supaRetailerId) return { totalAll: 0, totalRemaining: 0 };
      try {
        const { data: rows, error } = await supabase.from('retailer_allocations').select('allocated_amount,remaining_amount').eq('retailer_id', supaRetailerId);
        console.debug('Supabase retailer_allocations fetch rows:', rows, 'error:', error);
        if (!error && Array.isArray(rows)) {
          const totalAll = rows.reduce((s: number, r: any) => s + Number(r.allocated_amount || 0), 0);
          const totalRemaining = rows.reduce((s: number, r: any) => s + Number(r.remaining_amount || 0), 0);
          return { totalAll, totalRemaining };
        }
      } catch (e) {
        console.warn('Supabase allocations fetch failed', e);
      }
      return { totalAll: 0, totalRemaining: 0 };
    };

    const fetchCitizens = async (supaRetailerId: string | null) => {
      if (!supabase || !supaRetailerId) {
        setRecentRegistrationsState([]);
        setCitizensCount(0);
        setStats((prev) => ({ ...prev, registeredCitizens: 0 }));
        return;
      }
      try {
        const { data: citizensRows, error: citErr } = await supabase.from('profiles').select('id,full_name,cnic,created_at,email,metadata').eq('role', 'citizen').limit(1000);
        let registeredCitizens = 0;
        let recentRegs: any[] = [];
        if (!citErr && Array.isArray(citizensRows)) {
          const matches = citizensRows.filter((c: any) => {
            const regBy = c.metadata?.registeredBy;
            return regBy === supaRetailerId || regBy === (user as any).email;
          });
          registeredCitizens = matches.length;
          recentRegs = matches.slice(0, 5).map((c: any) => ({ id: c.id, name: c.full_name || c.metadata?.applicantName || 'Unknown', cnic: c.cnic || '', date: c.created_at?.slice(0,10) || '', status: (c.metadata?.status) || 'active' }));
        }
        setStats((prev) => ({ ...prev, registeredCitizens }));
        setCitizensCount(registeredCitizens);
        setRecentRegistrationsState(recentRegs.length ? recentRegs : []);
      } catch (e) {
        console.warn('Failed to fetch citizens from Supabase', e);
        setRecentRegistrationsState([]);
      }
    };

    const fetchDistributionTotal = async (supaRetailerId: string | null) => {
      if (!supabase || !supaRetailerId) {
        setStats((prev) => ({ ...prev, totalRevenue: 0 }));
        return 0;
      }
      try {
        const { data: rows, error } = await supabase.from('distribution_transactions').select('amount').eq('retailer_id', supaRetailerId).limit(1000);
        if (error) throw error;
        const total = Array.isArray(rows) ? rows.reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0) : 0;
        setStats((prev) => ({ ...prev, totalRevenue: total }));
        return total;
      } catch (e) {
        console.warn('Failed to fetch distribution total for retailer', supaRetailerId, e);
        setStats((prev) => ({ ...prev, totalRevenue: 0 }));
        return 0;
      }
    };

    const load = async () => {
      setIsLoading(true);
      if (!user || !user.id) {
        setAvailableAllocation(0);
        setIsLoading(false);
        return null;
      }

      // If user is a temporary application user, load application details from Supabase (profiles)
      if ((user as any).applicationId) {
        if (supabase) {
          try {
            const { data: appProfile, error: appErr } = await supabase.from('profiles').select('*').eq('id', (user as any).applicationId).limit(1).single();
            if (!appErr && appProfile) {
              const appLike: any = {
                id: appProfile.id,
                applicantName: appProfile.full_name || appProfile.metadata?.applicantName || '',
                email: appProfile.email,
                phone: appProfile.phone,
                cnic: appProfile.cnic,
                storeName: appProfile.metadata?.storeName || appProfile.full_name || '',
                storeAddress: appProfile.metadata?.storeAddress || '',
                licenseNumber: appProfile.metadata?.licenseNumber || '',
                documents: appProfile.documents || appProfile.metadata?.documents || {},
                password: undefined,
                location: appProfile.metadata?.location || { latitude: 0, longitude: 0 },
                isActive: !!appProfile.is_active,
                status: appProfile.application_status || 'pending',
                appliedAt: appProfile.created_at || new Date().toISOString(),
                reviewedBy: appProfile.metadata?.reviewedBy,
                reviewedAt: appProfile.metadata?.reviewedAt,
                rejectionReason: appProfile.metadata?.rejectionReason,
                metadata: appProfile.metadata || {}
              };
              setAppData(appLike);
              setEditForm(appLike);
            } else {
              setAppData(null);
              setEditForm({});
            }
          } catch (e) {
            setAppData(null);
            setEditForm({});
          }
        } else {
          setAppData(null);
          setEditForm({});
        }
        setIsLoading(false);
        return null;
      }

      // If user is a temporary application user, load application details from Supabase (profiles)
      if ((user as any).applicationId) {
        if (supabase) {
          try {
            const { data: appProfile, error: appErr } = await supabase.from('profiles').select('*').eq('id', (user as any).applicationId).limit(1).single();
            if (!appErr && appProfile) {
              const appLike: any = {
                id: appProfile.id,
                applicantName: appProfile.full_name || appProfile.metadata?.applicantName || '',
                email: appProfile.email,
                phone: appProfile.phone,
                cnic: appProfile.cnic,
                storeName: appProfile.metadata?.storeName || appProfile.full_name || '',
                storeAddress: appProfile.metadata?.storeAddress || '',
                licenseNumber: appProfile.metadata?.licenseNumber || '',
                documents: appProfile.documents || appProfile.metadata?.documents || {},
                password: undefined,
                location: appProfile.metadata?.location || { latitude: 0, longitude: 0 },
                isActive: !!appProfile.is_active,
                status: appProfile.application_status || 'pending',
                appliedAt: appProfile.created_at || new Date().toISOString(),
                reviewedBy: appProfile.metadata?.reviewedBy,
                reviewedAt: appProfile.metadata?.reviewedAt,
                rejectionReason: appProfile.metadata?.rejectionReason,
                metadata: appProfile.metadata || {}
              };
              setAppData(appLike);
              setEditForm(appLike);
            } else {
              setAppData(null);
              setEditForm({});
            }
          } catch (e) {
            setAppData(null);
            setEditForm({});
          }
        } else {
          setAppData(null);
          setEditForm({});
        }
        return;
      }

      try {
        // Refresh profile from Supabase
        let profile: any = null;
        if (supabase) {
          try {
            const byId = await supabase.from('profiles').select('*').eq('id', (user as any).id).limit(1).single();
            if (!byId.error && byId.data) profile = byId.data;
          } catch (e) {
            // ignore
          }

          if (!profile && (user as any).email) {
            try {
              const byEmail = await supabase.from('profiles').select('*').eq('email', (user as any).email).limit(1).single();
              if (!byEmail.error && byEmail.data) profile = byEmail.data;
            } catch (e) {
              // ignore
            }
          }

          if (profile) {
            const appLike: any = {
              id: profile.id,
              applicantName: profile.full_name || profile.metadata?.applicantName || '',
              email: profile.email,
              phone: profile.phone,
              cnic: profile.cnic,
              storeName: profile.metadata?.storeName || profile.full_name || '',
              storeAddress: profile.metadata?.storeAddress || '',
              licenseNumber: profile.metadata?.licenseNumber || '',
              documents: profile.documents || profile.metadata?.documents || {},
              password: undefined,
              location: profile.metadata?.location || { latitude: 0, longitude: 0 },
              isActive: !!profile.is_active,
              status: profile.application_status || 'pending',
              appliedAt: profile.created_at || new Date().toISOString(),
              reviewedBy: profile.metadata?.reviewedBy,
              reviewedAt: profile.metadata?.reviewedAt,
              rejectionReason: profile.metadata?.rejectionReason,
              metadata: profile.metadata || {}
            };
            setAppData(appLike);
            setEditForm(appLike);

            // update auth store so UI reflects latest profile status/isActive
            try {
              updateUser({
                applicationStatus: appLike.status,
                isActive: appLike.isActive,
                storeName: appLike.storeName,
                storeAddress: appLike.storeAddress,
              } as any);
            } catch (e) {
              // ignore
            }
          }
        }

        // Resolve retailer id
        const isUuid = (s: any) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
        let supaRetailerId: string | null = null;
        if (profile && profile.id) supaRetailerId = profile.id;
        else if (isUuid((user as any).id)) supaRetailerId = (user as any).id;
        else if ((user as any).email && supabase) {
          try {
            const { data: found } = await supabase.from('profiles').select('id').eq('email', (user as any).email).limit(1).single();
            if (found && (found as any).id) supaRetailerId = (found as any).id;
          } catch (e) {
            // ignore
          }
        }

        // Fetch allocations
        const allocRes = await fetchAllocations(supaRetailerId);
        setTotalAllocated(allocRes.totalAll || 0);
        setAvailableAllocation(allocRes.totalRemaining || 0);
  // Fetch citizens and recent registrations
  await fetchCitizens(supaRetailerId);

  // Fetch total distributed amount (sum of distribution_transactions.amount for this retailer)
  await fetchDistributionTotal(supaRetailerId);
        setIsLoading(false);
        return supaRetailerId;
      } catch (err) {
        console.error('Failed to load profile/allocations', err);
        setAvailableAllocation(0);
        setIsLoading(false);
      }
    };

    (async () => {
      const retailerId = await load();

      // set up a subscription specifically for the current user's profile (by id or email)
  let channelAlloc: any = null;
  let channelProfilesUser: any = null;
  let channelTx: any = null;
      try {
        if (supabase && (user as any)) {
          try {
            const userId = (user as any).id;
            const userEmail = (user as any).email;

            // subscribe to changes to this user's profile so applicant users get updated when admin approves
            if (userId) {
              channelProfilesUser = supabase.channel(`profiles:user:${userId}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, async () => {
                  // reload on any change to the user's profile
                  try { await load(); } catch (e) { console.warn('Profile change reload failed', e); }
                }).subscribe();
            } else if (userEmail) {
              // fallback subscribe by email
              const safeEmail = userEmail.replace(/@/g, '%40');
              channelProfilesUser = supabase.channel(`profiles:user:email:${safeEmail}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `email=eq.${userEmail}` }, async () => {
                  try { await load(); } catch (e) { console.warn('Profile change reload failed', e); }
                }).subscribe();
            }

            // Also subscribe to allocations for this retailerId (if resolved)
            if (retailerId) {
              channelAlloc = supabase.channel(`retailer_allocations:${retailerId}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'retailer_allocations', filter: `retailer_id=eq.${retailerId}` }, (payload: any) => {
                  if (!payload) return;
                  fetchAllocations(retailerId).then(res => {
                    setTotalAllocated(res.totalAll || 0);
                    setAvailableAllocation(res.totalRemaining || 0);
                  });
                }).subscribe();

              // subscribe to distribution transactions for this retailer so allocations update after a distribution
              channelTx = supabase.channel(`distribution_transactions:${retailerId}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'distribution_transactions', filter: `retailer_id=eq.${retailerId}` }, (payload: any) => {
                  // when a transaction is created/updated/deleted, refresh allocations
                  if (!payload) return;
                  fetchAllocations(retailerId).then(res => {
                    setTotalAllocated(res.totalAll || 0);
                    setAvailableAllocation(res.totalRemaining || 0);
                  }).catch(e => console.warn('Failed to refresh allocations after transaction change', e));

                  // refresh total distributed amount
                  fetchDistributionTotal(retailerId).catch(e => console.warn('Failed to refresh distribution total after transaction change', e));
                }).subscribe();

              // subscribe to profile changes that might affect registered citizens
              supabase.channel(`profiles:all:${retailerId}`)
                .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (payload: any) => {
                  const changed = payload?.new || payload?.old;
                  if (!changed) return;
                  const role = changed.role || (changed.metadata && changed.metadata.role);
                  if (role === 'citizen' || (changed.metadata && (changed.metadata.registeredBy === retailerId || changed.metadata.registeredBy === (user as any).email))) {
                    fetchCitizens(retailerId);
                  }
                }).subscribe();
            }
          } catch (e) {
            console.warn('Realtime subscription setup failed', e);
          }
        }
      } catch (e) {
        // ignore
      }

      // expose on window for quick debugging in dev
      // @ts-ignore
      (window as any).__refreshRetailerDashboard = load;

      return () => {
  try { if (channelAlloc && channelAlloc.unsubscribe) channelAlloc.unsubscribe(); } catch (e) { /* ignore */ }
  try { if (channelTx && channelTx.unsubscribe) channelTx.unsubscribe(); } catch (e) { /* ignore */ }
  try { if (channelProfilesUser && channelProfilesUser.unsubscribe) channelProfilesUser.unsubscribe(); } catch (e) { /* ignore */ }
      };
    })();
  }, [user]);

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target as HTMLInputElement;
    // support nested names like 'documents.cnicCopy' and plain fields
    if (name.includes('.')) {
      const parts = name.split('.');
      setEditForm((prev: any) => {
        const next = { ...(prev || {}) };
        let cur: any = next;
        for (let i = 0; i < parts.length - 1; i++) {
          const p = parts[i];
          cur[p] = cur[p] || {};
          cur = cur[p];
        }
        cur[parts[parts.length - 1]] = value;
        return next;
      });
    } else {
      setEditForm((prev: any) => ({ ...prev, [name]: value }));
    }
  };

  const handleResubmit = async () => {
    if (!appData) return;
    try {
      await new Promise(r => setTimeout(r, 800));
      if (supabase) {
        // Prepare update payload
        const updatePayload: any = {};
        if (editForm.applicantName) updatePayload.full_name = editForm.applicantName;
        if (editForm.phone) updatePayload.phone = editForm.phone;
        if (editForm.cnic) updatePayload.cnic = editForm.cnic;
        // merge metadata
        const newMeta = { ...(appData?.metadata || {}), storeName: editForm.storeName, storeAddress: editForm.storeAddress, licenseNumber: editForm.licenseNumber, documents: editForm.documents || {} };
        updatePayload.metadata = newMeta;
        const { error: updErr } = await supabase.from('profiles').update(updatePayload).eq('id', appData.id);
        if (updErr) throw updErr;

        // refresh from Supabase
        const { data: refreshed } = await supabase.from('profiles').select('*').eq('id', appData.id).limit(1).single();
        if (refreshed) {
          const appLike: any = {
            id: refreshed.id,
            applicantName: refreshed.full_name || refreshed.metadata?.applicantName || '',
            email: refreshed.email,
            phone: refreshed.phone,
            cnic: refreshed.cnic,
            storeName: refreshed.metadata?.storeName || refreshed.full_name || '',
            storeAddress: refreshed.metadata?.storeAddress || '',
            licenseNumber: refreshed.metadata?.licenseNumber || '',
            documents: refreshed.documents || refreshed.metadata?.documents || {},
            password: undefined,
            location: refreshed.metadata?.location || { latitude: 0, longitude: 0 },
            isActive: !!refreshed.is_active,
            status: refreshed.application_status || 'pending',
            appliedAt: refreshed.created_at || new Date().toISOString(),
            reviewedBy: refreshed.metadata?.reviewedBy,
            reviewedAt: refreshed.metadata?.reviewedAt,
            rejectionReason: refreshed.metadata?.rejectionReason,
            metadata: refreshed.metadata || {}
          };
          setAppData(appLike);
          setEditForm(appLike);
        }
      } else {
        throw new Error('Cannot resubmit: Supabase not available');
      }
      setEditing(false);
      show('Application updated and resubmitted for review', 'success');
    } catch (err) {
      console.error(err);
      show('Failed to resubmit', 'error');
    }
  };

  // file upload handlers: convert files to object URLs and store in editForm
  const setNestedField = (name: string, value: any) => {
    if (name.includes('.')) {
      const parts = name.split('.');
      setEditForm((prev: any) => {
        const next = { ...(prev || {}) };
        let cur: any = next;
        for (let i = 0; i < parts.length - 1; i++) {
          const p = parts[i];
          cur[p] = cur[p] || {};
          cur = cur[p];
        }
        cur[parts[parts.length - 1]] = value;
        return next;
      });
    } else {
      setEditForm((prev: any) => ({ ...(prev || {}), [name]: value }));
    }
  };

  const handleFileChangeSingle = (fieldName: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // create an object URL for demo persistence/viewing
    const url = URL.createObjectURL(file);
    setNestedField(fieldName, url);
  };

  const handleFileChangeMultiple = (fieldName: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const urls = files.map(f => URL.createObjectURL(f));
    setNestedField(fieldName, urls);
  };

  // placeholders used until Supabase fetch populates them


  // placeholders

  // If logged-in user is an applicant with a non-approved status, show application UI.
  // If applicationStatus === 'approved' we should show the main retailer dashboard.
  if ((user as any)?.applicationStatus && (user as any).applicationStatus !== 'approved') {
    const status = (user as any).applicationStatus;
    return (
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-12 h-12 rounded-md object-cover shadow-sm" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Retailer Application Status</h1>
              <div>
                <dt className="text-sm font-medium text-gray-500 truncate">Remaining Allocated Funds (Available)</dt>
                <dd className="text-2xl font-semibold text-gray-900">{isLoading ? 'Loading...' : formatCurrency(availableAllocation)}</dd>
                <dd className="mt-1 text-xs text-gray-500">Total allocated: {formatCurrency(totalAllocated)}</dd>
              </div>
              {status === 'pending' && (
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded">
                  <h3 className="font-semibold text-yellow-900">Your application is pending</h3>
                  <p className="text-sm text-yellow-700 mt-2">Thank you for applying. Your application is under review by the admin. You will be notified once a decision is made.</p>
                </div>
              )}

              {status === 'rejected' && appData && (
                <div>
                  <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded mb-6">
                    <h3 className="font-semibold text-red-900">Your application was rejected</h3>
                    <p className="text-sm text-red-700 mt-2">Please update the application and resubmit. Reason: <strong>{appData.rejectionReason || 'Not specified'}</strong></p>
                  </div>

                  {!editing ? (
                    <div className="bg-white shadow rounded-lg p-6">
                      <h4 className="font-medium mb-3">Application Details</h4>
                      <p><strong>Store:</strong> {appData.storeName}</p>
                      <p><strong>Address:</strong> {appData.storeAddress}</p>
                      <p><strong>Email:</strong> {appData.email}</p>
                      <div className="mt-4">
                        <button onClick={() => setEditing(true)} className="px-4 py-2 bg-primary-600 text-white rounded">Edit & Resubmit</button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white shadow rounded-lg p-6">
                      <h4 className="font-medium mb-3">Edit Application</h4>
                      <div className="grid grid-cols-1 gap-3">
                        <label className="text-sm text-gray-600">Applicant Name</label>
                        <input name="applicantName" value={editForm.applicantName || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">Email (cannot change)</label>
                        <input name="email" value={editForm.email || ''} onChange={handleEditChange} className="border p-2 rounded bg-gray-50" readOnly />

                        <label className="text-sm text-gray-600">Password (for login)</label>
                        <input name="password" type="password" value={editForm.password || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">Phone</label>
                        <input name="phone" value={editForm.phone || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">CNIC</label>
                        <input name="cnic" value={editForm.cnic || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">Store Name</label>
                        <input name="storeName" value={editForm.storeName || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">Store Address</label>
                        <input name="storeAddress" value={editForm.storeAddress || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">License Number</label>
                        <input name="licenseNumber" value={editForm.licenseNumber || ''} onChange={handleEditChange} className="border p-2 rounded" />

                        <label className="text-sm text-gray-600">CNIC Copy (upload)</label>
                        <input type="file" accept="image/*,.pdf" onChange={handleFileChangeSingle('documents.cnicCopy')} className="border p-2 rounded" />
                        {(editForm.documents && (editForm.documents.cnicCopy || editForm.documents.cnic_copy)) && (
                          <div className="text-xs text-gray-500 mt-1">Current: <a target="_blank" rel="noreferrer" className="underline text-primary-600" href={editForm.documents.cnicCopy || editForm.documents.cnic_copy}>View</a></div>
                        )}

                        <label className="text-sm text-gray-600">License Copy (upload)</label>
                        <input type="file" accept="image/*,.pdf" onChange={handleFileChangeSingle('documents.licenseCopy')} className="border p-2 rounded" />
                        {(editForm.documents && (editForm.documents.licenseCopy || editForm.documents.license_copy)) && (
                          <div className="text-xs text-gray-500 mt-1">Current: <a target="_blank" rel="noreferrer" className="underline text-primary-600" href={editForm.documents.licenseCopy || editForm.documents.license_copy}>View</a></div>
                        )}

                        <label className="text-sm text-gray-600">Store Pictures (upload multiple)</label>
                        <input type="file" accept="image/*" multiple onChange={handleFileChangeMultiple('documents.storePictures')} className="border p-2 rounded" />
                        {(editForm.documents && Array.isArray(editForm.documents.storePictures || editForm.documents.store_pictures) && (editForm.documents.storePictures || editForm.documents.store_pictures).length > 0) && (
                          <div className="mt-2 grid grid-cols-3 gap-2">
                            {(editForm.documents.storePictures || editForm.documents.store_pictures).map((u: string, idx: number) => (
                              <a key={idx} href={u} target="_blank" rel="noreferrer">
                                <img src={u} alt={`store-${idx}`} className="h-20 w-20 object-cover rounded" />
                              </a>
                            ))}
                          </div>
                        )}
                        <div className="text-xs text-gray-500 mt-2">Or paste comma-separated image URLs below</div>
                        <textarea name="documents.storePictures" value={Array.isArray(editForm.documents?.storePictures || editForm.documents?.store_pictures) ? ((editForm.documents.storePictures || editForm.documents.store_pictures) as string[]).join(',') : (editForm.documents?.storePictures || editForm.documents?.store_pictures || '')} onChange={(e) => {
                          // keep storePictures as array in state and populate both common keys for compatibility
                          const val = e.target.value;
                          const parts = val.split(',').map((s) => s.trim()).filter(Boolean);
                          setEditForm((prev: any) => ({ ...(prev || {}), documents: { ...(prev?.documents || {}), storePictures: parts, store_pictures: parts } }));
                        }} className="border p-2 rounded h-24" />

                        <div className="flex gap-2 mt-4">
                          <button onClick={handleResubmit} className="px-4 py-2 bg-primary-600 text-white rounded">Resubmit</button>
                          <button onClick={() => setEditing(false)} className="px-4 py-2 border rounded">Cancel</button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-12 h-12 rounded-md object-cover shadow-sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Retailer Dashboard — Digital Rashan Card</h1>
            <p className="mt-1 text-sm text-gray-600">
              This retailer portal is part of a government-funded digital rashan card program. Citizens may register through partner retailers; applications are sent to admin for approval. Use this dashboard to manage cardholder registrations and process rashan distributions.
            </p>
          </div>
        </div>
      </div>
      {/* Quick Actions removed */}

      {/* Stats Grid: Registered Citizens, Distribution Value, Approved Citizens */}
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Registered Rashan Cardholders</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{stats.registeredCitizens}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Rashan Distributed (PKR)</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{formatCurrency(stats.totalRevenue)}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
                <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Approved Cardholders</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{citizensCount || stats.registeredCitizens}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <div className="flex items-start justify-between">
                    <div>
                      <dt className="text-sm font-medium text-gray-500 truncate">Remaining Allocated Funds (Available)</dt>
                      <dd className="text-2xl font-semibold text-gray-900">{isLoading ? 'Loading...' : formatCurrency(availableAllocation)}</dd>
                      <dd className="mt-1 text-xs text-gray-500">Total allocated: {formatCurrency(totalAllocated)}</dd>
                      <dd className="mt-1 text-xs text-gray-400">(Updated after each distribution)</dd>
                    </div>
                    <div className="ml-4">
                      <button onClick={() => (window as any).__refreshRetailerDashboard?.()} className="text-sm text-primary-600 underline">Refresh</button>
                    </div>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Registrations */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Recent Rashan Card Registrations
            </h3>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                {isLoading ? (
                  <li className="py-5 text-center text-sm text-gray-500">Loading recent registrations...</li>
                ) : recentRegistrationsState.length === 0 ? (
                  <li className="py-5 text-center text-sm text-gray-500">No recent registrations</li>
                ) : recentRegistrationsState.map((registration) => (
                  <li key={registration.id} className="py-5">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <Users className="h-4 w-4 text-primary-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {registration.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          CNIC: {registration.cnic}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          registration.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {registration.status}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {registration.date}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                View all cardholders
              </button>
            </div>
          </div>
        </div>

      </div>
      {/* citizen form removed from dashboard - use Register page */}
    </div>
  );
};

export default RetailerDashboard;