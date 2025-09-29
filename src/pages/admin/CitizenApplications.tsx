import React, { useEffect, useState } from 'react';
import localDb from '../../services/localDb';
import CitizenApplicationReviewModal from '../../components/admin/CitizenApplicationReviewModal';
import { Card, CardBody, Button } from '../../components/ui';

const CitizenApplicationsPage: React.FC = () => {
  const [apps, setApps] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);

  const load = () => {
    const list = localDb.getCitizenApplications();
    setApps(list.filter(a => a.status === 'pending' || !a.status));
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (id: string) => {
    await localDb.approveCitizenApplication(id);
    load();
  };

  const handleReject = async (id: string, reason?: string) => {
    await localDb.rejectCitizenApplication(id, reason);
    load();
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-semibold mb-4">Citizen Applications</h2>

      {apps.length === 0 ? (
        <Card>
          <CardBody>
            <p className="text-sm text-gray-600">No pending citizen applications.</p>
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
              <div>
                <Button onClick={() => setSelected(app)}>Review</Button>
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
