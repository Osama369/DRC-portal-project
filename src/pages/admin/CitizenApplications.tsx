import React, { useEffect, useState } from 'react';
// Supabase is the source of truth for citizen applications
import CitizenApplicationReviewModal from '../../components/admin/CitizenApplicationReviewModal';
import { Card, CardBody, Button } from '../../components/ui';
import supabase from '../../lib/supabaseClient';

const CitizenApplicationsPage: React.FC = () => {
  const [apps, setApps] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);

  const load = async () => {
    if (!supabase) {
      console.warn('Supabase client not available - cannot load citizen applications');
      setApps([]);
      return;
    }

    try {
      // Load all citizens so we can show their application status (pending/approved/rejected)
      const { data: rows, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'citizen');

      if (error) {
        console.error('Error fetching citizen applications from Supabase', error);
        setApps([]);
        return;
      }

      if (!Array.isArray(rows)) {
        setApps([]);
        return;
      }

      const list = rows.map((p: any) => ({
        id: p.id,
        cnic: p.cnic || (p.metadata && p.metadata.cnic) || '',
        name: p.full_name || '',
        marriedStatus: p.metadata?.marriedStatus,
        phone: p.phone,
        address: p.metadata?.address,
        picture: p.metadata?.documents?.picture || '',
        nicPicture: p.metadata?.documents?.nicPicture || '',
        registeredBy: p.metadata?.registeredBy || '',
        status: p.application_status || 'pending'
      }));

      // keep all entries so admin can see approved / rejected statuses as well
      setApps(list);
    } catch (err) {
      console.error('Error loading citizen applications', err);
      setApps([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (id: string) => {
    if (!supabase) {
      console.warn('Supabase client not available - cannot approve application');
      return;
    }

    try {
      const { error } = await supabase.from('profiles').update({ application_status: 'approved', is_active: true }).eq('id', id);
      if (error) throw error;
      await load();
      return;
    } catch (err) {
      console.error('Approve citizen error', err);
    }
  };

  const handleReject = async (id: string, reason?: string) => {
    if (!supabase) {
      console.warn('Supabase client not available - cannot reject application');
      return;
    }

    try {
      // merge rejection reason into metadata safely
      const { data: profile, error: fetchErr } = await supabase.from('profiles').select('metadata').eq('id', id).single();
      if (fetchErr) throw fetchErr;
      const newMetadata = { ...((profile as any)?.metadata || {}), rejectionReason: reason };
      const { error } = await supabase.from('profiles').update({ application_status: 'rejected', is_active: false, metadata: newMetadata }).eq('id', id);
      if (error) throw error;
      await load();
      return;
    } catch (err) {
      console.error('Reject citizen error', err);
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold mb-4">Citizen Applications</h2>

      {apps.length === 0 ? (
        <Card>
          <CardBody>
            <p className="text-sm text-gray-600">No citizen applications found.</p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-3">
          {apps.map(app => (
            <Card key={app.id} className="p-4 flex items-center justify-between">
              <div>
                <div className="font-medium">{app.name}</div>
                <div className="text-xs text-gray-500">CNIC: {app.cnic}</div>
                <div className="text-xs text-gray-500">Submitted by: {app.registeredBy}</div>
              </div>
              <div className="flex items-center gap-3">
                {/* status badge */}
                {app.status === 'approved' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Approved</span>
                )}
                {app.status === 'rejected' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">Rejected</span>
                )}
                {(app.status === 'pending' || !app.status) && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Pending</span>
                )}

                {/* only show Review button for pending apps */}
                {(app.status === 'pending' || !app.status) ? (
                  <Button onClick={() => setSelected(app)}>Review</Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}

      {selected && (
        <CitizenApplicationReviewModal
          application={selected}
          onClose={() => setSelected(null)}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}
    </div>
  );
};

export default CitizenApplicationsPage;
