import React, { useEffect, useState } from 'react';
import { Users, Store, CreditCard, Activity, DollarSign } from 'lucide-react';
import { formatCurrency, formatCurrencyCompact } from '../../utils/currency';
// localDb removed: rely on Supabase for admin data
import AllocateFundsModal from '../../components/admin/AllocateFundsModal';
import { useToast } from '../../components/ui/ToastProvider';
import supabase from '../../lib/supabaseClient';

const AdminDashboard: React.FC = () => {
  const { show } = useToast();
  // Stats (start with sensible defaults; we'll attempt to load live values from Supabase)
  const [stats, setStats] = useState({
    totalCitizens: 0,
    totalRetailers: 0,
    totalTransactions: 0,
    totalSubsidyDistributed: 0,
    monthlyGrowth: {
      citizens: 0,
      transactions: 0,
      subsidyAmount: 0,
    }
  });

  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  

  const [retailers, setRetailers] = useState<any[]>([]);
  const [pendingApps, setPendingApps] = useState<any[]>([]);
  const [selectedRetailer, setSelectedRetailer] = useState<any | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailsRetailer, setDetailsRetailer] = useState<any | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [allocations, setAllocations] = useState<any[]>([]);

  useEffect(() => {
    // Fetch both stats and retailer lists on load
    fetchStats();
    fetchRetailerLists();
    fetchRecentTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRecentTransactions = async () => {
    if (!supabase) return;
    setTxLoading(true);
    try {
      const { data, error } = await supabase.from('distribution_transactions').select('id,retailer_id,citizen_id,amount,items,created_at').order('created_at', { ascending: false }).limit(10);
      if (error) throw error;
      const txs = Array.isArray(data) ? data : [];

      // batch fetch names for retailers and citizens
      const citizenIds = Array.from(new Set(txs.map((t: any) => t.citizen_id).filter(Boolean)));
      const retailerIds = Array.from(new Set(txs.map((t: any) => t.retailer_id).filter(Boolean)));
      const nameMap: Record<string,string> = {};
      if (citizenIds.length > 0) {
        const { data: citizens } = await supabase.from('profiles').select('id,full_name').in('id', citizenIds);
        (citizens || []).forEach((c: any) => { nameMap[c.id] = c.full_name || ''; });
      }
      if (retailerIds.length > 0) {
        const { data: retailersP } = await supabase.from('profiles').select('id,full_name').in('id', retailerIds);
        (retailersP || []).forEach((r: any) => { nameMap[r.id] = r.full_name || ''; });
      }

      const rows = txs.map((t: any) => ({
        ...t,
        retailer_name: nameMap[t.retailer_id] || t.retailer_id,
        citizen_name: nameMap[t.citizen_id] || t.citizen_id,
      }));
      setRecentTransactions(rows);
    } catch (e) {
      console.error('Failed to load recent distribution transactions', e);
    } finally {
      setTxLoading(false);
    }
  };

  // Fetch counts / simple aggregates safely from Supabase
  const fetchStats = async () => {
    if (!supabase) return;
    try {
      // total citizens
      const { count: citizensCount, error: cErr } = await supabase.from('profiles').select('*', { head: true, count: 'exact' }).eq('role', 'citizen');
      if (cErr && cErr.code) {
        console.warn('Error counting citizens:', cErr.message || cErr);
      }

      // total approved retailers
      const { count: retailersCount, error: rErr } = await supabase.from('profiles').select('*', { head: true, count: 'exact' }).eq('role', 'retailer').eq('application_status', 'approved');
      if (rErr && rErr.code) {
        console.warn('Error counting retailers:', rErr.message || rErr);
      }

      // total transactions (optional table)
      let transactionsCount = 0;
      try {
        const { count: txCount, error: txErr } = await supabase.from('transactions').select('*', { head: true, count: 'exact' });
        if (txErr) throw txErr;
        transactionsCount = txCount || 0;
      } catch (txE) {
        // Table may not exist or RLS blocked; leave at 0 and log helpful message
        console.warn('Could not fetch transactions count. If you expect this table, ensure it exists and client policies allow selects.', txE);
      }

      // total subsidy distributed (try retailer_allocations sum)
      let subsidySum = 0;
      try {
        const { data: allocs, error: allocErr } = await supabase.from('retailer_allocations').select('allocated_amount');
        if (allocErr) throw allocErr;
        if (Array.isArray(allocs)) {
          subsidySum = allocs.reduce((s: number, a: any) => s + (Number(a.allocated_amount) || 0), 0);
        }
      } catch (allocE) {
        console.warn('Could not fetch retailer_allocations sum. Ensure table exists or run the migration.', allocE);
      }

      setStats((prev) => ({
        ...prev,
        totalCitizens: citizensCount || 0,
        totalRetailers: retailersCount || 0,
        totalTransactions: transactionsCount || 0,
        totalSubsidyDistributed: subsidySum || 0
      }));
    } catch (e) {
      console.error('Failed to load stats from Supabase', e);
    }
  };

  const fetchRetailerLists = async () => {
    if (!supabase) {
      show('Supabase not configured. Admin lists are empty.', 'info');
      setRetailers([]);
      setPendingApps([]);
      return;
    }

    try {
      const { data: rows, error } = await supabase.from('profiles').select('*').eq('role', 'retailer');
      if (error) throw error;
      const all = Array.isArray(rows) ? rows : [];

      const apps = all
        .filter((p: any) => ((p.application_status || 'pending') !== 'approved'))
        .map((p: any) => ({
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
        }));

      const approved = all
        .filter((p: any) => (p.application_status || '') === 'approved')
        .map((p: any) => ({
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
        }));

      setPendingApps((apps || []).filter((a: any) => a.status === 'pending'));
      setRetailers(approved);
    } catch (err) {
      console.error('Error fetching from Supabase:', err);
      show('Failed to load retailers. Check console for details.', 'error');
      setRetailers([]);
      setPendingApps([]);
    }
  };

  const fetchAllocations = async (retailerId: string) => {
    if (!supabase) return setAllocations([]);
    try {
      const { data, error } = await supabase
        .from('retailer_allocations')
        .select('*')
        .eq('retailer_id', retailerId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setAllocations(Array.isArray(data) ? data : []);
    } catch (e: any) {
      console.warn('Could not fetch retailer_allocations for retailer', retailerId, e);
  show('Unable to load allocations. Ensure retailer_allocations table exists and client policies allow select.', 'info');
      setAllocations([]);
    }
  };

  const openAllocate = (retailer: any) => {
    setSelectedRetailer(retailer);
    setModalOpen(true);
  };

  const onAllocated = async () => {
    // reload allocations or retailers if needed
    // Re-run Supabase fetch logic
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
        storeAddress: (p.metadata && p.metadata.storeAddress) || p.full_name || '',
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
      }));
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
      }));
      setPendingApps(apps);
      setRetailers(approved);
      // refresh stats as allocations changed
      await fetchStats();
      // refresh retailer lists too
      await fetchRetailerLists();
      // refresh allocations for selected retailer if any
      if (selectedRetailer && selectedRetailer.id) {
        await fetchAllocations(selectedRetailer.id);
      }
      return;
    } catch (e) {
      console.error('Error refreshing from Supabase after allocation', e);
    }

    console.warn('localDb removed: unable to refresh admin lists');
    setRetailers([]);
    setPendingApps([]);
  };

  const approveApp = async (appId: string) => {
    if (!supabase) { show('Supabase not configured. Cannot approve applications.', 'error'); return; }
    try {
      // Mark profile as approved and active
      const { error } = await supabase.from('profiles').update({ application_status: 'approved', is_active: true }).eq('id', appId);
      if (error) throw error;
      show('Application approved', 'success');
      await onAllocated();
    } catch (e) {
      console.error('Approve failed', e);
      show('Approve failed. See console for details.', 'error');
    }
  };

  const rejectApp = async (appId: string) => {
    const reason = window.prompt('Rejection reason (optional)') || undefined;
    if (!supabase) { show('Supabase not configured. Cannot reject applications.', 'error'); return; }
    try {
      const adminEmail = 'admin';
      const now = new Date().toISOString();
      const newMeta = { rejectionReason: reason, reviewedBy: adminEmail, reviewedAt: now };
      const { error } = await supabase.from('profiles').update({ application_status: 'rejected', is_active: false, metadata: newMeta }).eq('id', appId);
      if (error) throw error;
      show('Application rejected', 'info');
      // refresh pending
      const { data: rows } = await supabase.from('profiles').select('*').eq('application_status', 'pending');
      setPendingApps(Array.isArray(rows) ? rows : []);
    } catch (e) {
      console.error('Reject failed', e);
      show('Reject failed. See console for details.', 'error');
    }
  };

  const openDetails = (retailer: any) => {
    setDetailsRetailer(retailer);
    if (retailer && retailer.id) fetchAllocations(retailer.id);
    setDetailsOpen(true);
  };

  // The following no-op references are intentional: after removing the Pending/Approved retailers
  // UI, these variables/functions may be unused by the JSX but are still useful to keep for
  // admin workflows or future features. Reference them to avoid 'declared but never used' errors.
  void txLoading;
  void retailers;
  void pendingApps;
  void approveApp;
  void rejectApp;
  void openDetails;

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-12 h-12 rounded-md object-cover shadow-sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard — Digital Rashan Card</h1>
            <p className="mt-1 text-sm text-gray-600">Overview of the government-funded rashan distribution system</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Citizens
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalCitizens.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.citizens}% from last month
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Store className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Active Retailers
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalRetailers.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-blue-600">
                    Verified partners
                  </dd>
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
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Transactions
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalTransactions.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.transactions}% from last month
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <DollarSign className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Subsidy Distributed
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {formatCurrencyCompact(stats.totalSubsidyDistributed)}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.subsidyAmount}% from last month
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Transactions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Recent Transactions
            </h3>
            <div className="flow-root">
              {txLoading ? (
                <div className="py-6 text-center text-sm text-gray-500">Loading recent transactions...</div>
              ) : recentTransactions.length === 0 ? (
                <div className="py-6 text-center text-sm text-gray-500">No recent transactions.</div>
              ) : (
                <ul className="-my-5 divide-y divide-gray-200">
                  {recentTransactions.map((transaction) => (
                    <li key={transaction.id} className="py-5">
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <Activity className="h-4 w-4 text-primary-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-gray-900 truncate">{transaction.citizen_name || transaction.citizen_id || 'Unknown'}</p>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Transfer recorded</span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">{typeof transaction.items === 'string' ? transaction.items : JSON.stringify(transaction.items)}</p>
                          <p className="text-sm text-gray-700 mt-2 font-semibold">Total: {formatCurrency(Number(transaction.amount || 0))} — Retailer: {transaction.retailer_name || transaction.retailer_id}</p>
                        </div>
                        <div className="flex-shrink-0 text-right">
                          <p className="text-xs text-gray-500">{transaction.created_at ? new Date(transaction.created_at).toLocaleString() : ''}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                View all transactions
              </button>
            </div>
          </div>
        </div>

        {/* Pending Applications removed - admin will manage applications via the Applications page */}

          {/* Retailer Details Modal */}
          {detailsRetailer && detailsOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black opacity-40" onClick={() => setDetailsOpen(false)} />
              <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 z-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-lg font-semibold">Retailer Details</h2>
                    <p className="text-sm text-gray-600">Full information about the approved retailer</p>
                  </div>
                  <div>
                    <button onClick={() => setDetailsOpen(false)} className="text-gray-500">Close</button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Name</p>
                    <p className="font-medium">{detailsRetailer.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium">{detailsRetailer.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Store</p>
                    <p className="font-medium">{detailsRetailer.storeName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="font-medium">{detailsRetailer.storeAddress}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">License</p>
                    <p className="font-medium">{detailsRetailer.licenseNumber}</p>
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-2">
                  <button onClick={() => { openAllocate(detailsRetailer); setDetailsOpen(false); }} className="px-4 py-2 rounded-md bg-primary-600 text-white">Allocate Funds</button>
                </div>
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-700">Recent Allocations</h4>
                  {allocations.length === 0 ? (
                    <p className="text-sm text-gray-500 mt-2">No allocations found for this retailer.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-gray-100 border rounded-md">
                      {allocations.map((a: any) => (
                        <li key={a.id} className="p-3 flex justify-between items-center">
                          <div>
                            <div className="text-sm font-medium">{formatCurrency(Number(a.allocated_amount || 0))}</div>
                            <div className="text-xs text-gray-500">{new Date(a.created_at).toLocaleString()}</div>
                          </div>
                          <div className="text-sm text-gray-600">By: {a.created_by || a.created_by_email || 'admin'}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

        {/* Approved Retailers list removed from dashboard to declutter — use Retailers page for full management */}

        {selectedRetailer && (
          <AllocateFundsModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            retailer={selectedRetailer}
            onAllocated={onAllocated}
          />
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;