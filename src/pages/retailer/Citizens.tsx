import React, { useEffect, useMemo, useState } from 'react';
import supabase from '../../lib/supabaseClient';
import { useToast } from '../../components/ui/ToastProvider';
import { Card } from '../../components/ui';
import CitizenDetailModal from '../../components/retailer/CitizenDetailModal';
import AllocateTransactionModal from '../../components/retailer/AllocateTransactionModal';

const RetailerCitizensPage: React.FC = () => {
  const [citizens, setCitizens] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all');
  const [selected, setSelected] = useState<any | null>(null);
  const [allocatingFor, setAllocatingFor] = useState<any | null>(null);
  const { show } = useToast();

  const load = async () => {
    if (!supabase) {
      setCitizens([]);
      setApplications([]);
      return;
    }

    try {
      const { data: rows, error } = await supabase.from('profiles').select('*').eq('role', 'citizen');
      if (error || !Array.isArray(rows)) {
        console.error('Failed to fetch citizens from Supabase', error);
        setCitizens([]);
        setApplications([]);
        return;
      }

      const supaCitizens: any[] = [];
      const supaApps: any[] = [];
      for (const p of rows) {
        const item = {
          id: p.id,
          name: p.full_name || p.metadata?.name || '',
          cnic: p.cnic || p.metadata?.cnic || '',
          phone: p.phone || p.metadata?.phone || '',
          address: p.metadata?.address || '',
          status: (p.application_status === 'approved' || p.is_active) ? 'approved' : (p.application_status || 'pending'),
          picture: p.documents?.picture || p.metadata?.documents?.picture || '',
          nicPicture: p.documents?.nicPicture || p.metadata?.documents?.nicPicture || '',
          registeredBy: p.metadata?.registeredBy || '' ,
          source: p
        };
        if (p.application_status === 'approved' || p.is_active || item.status === 'approved') {
          supaCitizens.push(item);
        } else {
          supaApps.push({ id: item.id, name: item.name, cnic: item.cnic, phone: item.phone, address: item.address, status: p.application_status || 'pending', source: p });
        }
      }

      setCitizens(supaCitizens);
      setApplications(supaApps);
    } catch (err) {
      console.error('Failed to load citizen profiles from Supabase', err);
      setCitizens([]);
      setApplications([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const allRecords = useMemo(() => {
    // Merge citizen records and applications into a single table with a status
    const approved = citizens.map(c => ({
      id: c.id,
      name: c.name,
      cnic: c.cnic,
      phone: c.phone,
      address: c.address,
      // Use 'approved' for finalized records; default to 'pending' if unknown
      status: (c as any).isActive ? 'approved' : ((c as any).status || 'pending'),
      type: 'citizen',
      source: c
    }));

    const apps = applications.map(a => ({
      id: a.id,
      name: a.name,
      cnic: a.cnic,
      phone: a.phone,
      address: a.address,
      status: a.status,
      type: 'application',
      source: a
    }));

    return [...approved, ...apps];
  }, [citizens, applications]);

  const filtered = allRecords.filter(r => {
    if (statusFilter && statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (!query) return true;
    return r.cnic?.toLowerCase()?.includes(query.toLowerCase()) || r.name?.toLowerCase()?.includes(query.toLowerCase());
  });

  // status changes are handled via dedicated flows (admin approval). For retailer view, filter by status above.

  const handleDelete = () => {
    if (!confirm('Delete this record?')) return;
    // Deletion must be performed on Supabase. For now, show an info message.
    alert('Deletion is not supported in the client. Please use admin tools or Supabase console to remove records.');
  };

  const openDetail = (record: any) => {
    if (record.type === 'citizen') setSelected(record.source);
    else setSelected(null); // viewing application detail isn't supported in detail modal yet
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Citizens</h1>
          <p className="mt-1 text-sm text-gray-600">Manage citizens and view application statuses.</p>
        </div>
        <div className="flex items-center gap-3">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by CNIC or name" className="px-3 py-2 border rounded" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="px-3 py-2 border rounded">
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <button onClick={load} className="px-3 py-2 bg-primary-600 text-white rounded">Refresh</button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">CNIC</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.map(r => (
                <tr key={r.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{r.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{r.cnic}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{r.phone}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{r.address}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={
                      `inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        r.status === 'approved' ? 'bg-green-100 text-green-800' :
                        r.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        r.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                      }`
                    }>{r.status}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onClick={() => openDetail(r)} className="text-primary-600 hover:underline mr-3">View</button>
                    <button onClick={() => { if (r.type === 'citizen') setSelected(r.source); else { show('Edit not available for applications', 'info'); } }} className="text-primary-600 hover:underline mr-3">Edit</button>
                    <button onClick={() => setAllocatingFor(r.source)} className="text-primary-600 hover:underline mr-3">Allocate</button>
                    <button onClick={() => handleDelete()} className="text-red-600 hover:underline">Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">No records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <CitizenDetailModal
          citizen={selected}
          onClose={() => { setSelected(null); load(); }}
          onSaved={() => load()}
          onDeleted={() => load()}
        />
      )}

      {allocatingFor && (
        <AllocateTransactionModal
          open={!!allocatingFor}
          citizen={allocatingFor}
          onClose={() => setAllocatingFor(null)}
          onCreated={() => load()}
        />
      )}
    </div>
  );
};

export default RetailerCitizensPage;
