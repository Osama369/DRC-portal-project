import React, { useState } from 'react';
import { X, Check, Slash } from 'lucide-react';
import { Button, Card, CardBody } from '../ui';

interface CitizenApp {
  id: string;
  cnic: string;
  name: string;
  marriedStatus?: string;
  phone?: string;
  address?: string;
  picture?: string;
  nicPicture?: string;
  registeredBy?: string;
  status?: string;
}

interface Props {
  application: CitizenApp;
  onClose: () => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason?: string) => Promise<void>;
}

const CitizenApplicationReviewModal: React.FC<Props> = ({ application, onClose, onApprove, onReject }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const handleApprove = async () => {
    setIsProcessing(true);
    try {
      await onApprove(application.id);
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!confirm('Reject this citizen application?')) return;
    setIsProcessing(true);
    try {
      await onReject(application.id, rejectReason || undefined);
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="max-w-xl w-full">
        <div className="flex items-start justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-semibold">Review Citizen Application</h3>
            <p className="text-sm text-gray-600">{application.name} — {application.cnic}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0"><X className="h-4 w-4" /></Button>
        </div>

        <CardBody className="p-6 space-y-4">
          <div>
            <h4 className="font-medium">Applicant</h4>
            <p>{application.name}</p>
            <p className="text-xs text-gray-500">CNIC: {application.cnic}</p>
            <p className="text-xs text-gray-500">Marital Status: {application.marriedStatus}</p>
            <p className="text-xs text-gray-500">Phone: {application.phone}</p>
            <p className="text-xs text-gray-500">Address: {application.address}</p>
          </div>

          <div>
            <h4 className="font-medium">Documents</h4>
            <div className="flex gap-2 mt-2">
              {application.nicPicture ? (
                <img src={application.nicPicture} alt="nic" className="w-32 h-20 object-cover rounded" />
              ) : <div className="text-xs text-gray-500">CNIC picture not provided</div>}
              {application.picture ? (
                <img src={application.picture} alt="picture" className="w-32 h-20 object-cover rounded" />
              ) : <div className="text-xs text-gray-500">Photo not provided</div>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Rejection reason (optional)</label>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full mt-2 p-2 border rounded" rows={3} />
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleReject} disabled={isProcessing}><Slash className="h-4 w-4 mr-2" />Reject</Button>
            <Button variant="success" onClick={handleApprove} loading={isProcessing}><Check className="h-4 w-4 mr-2" />Approve</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default CitizenApplicationReviewModal;
