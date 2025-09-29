import React, { useState } from 'react';
import { X, Check, Slash } from 'lucide-react';
import { Button, Card, CardBody } from '../ui';
import type { RetailerApplication } from '../../types';

interface Props {
  application: RetailerApplication;
  onClose: () => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason?: string) => Promise<void>;
}

const ApplicationReviewModal: React.FC<Props> = ({ application, onClose, onApprove, onReject }) => {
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
    if (!confirm('Are you sure you want to reject this application?')) return;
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
      <Card className="max-w-2xl w-full">
        <div className="flex items-start justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-semibold">Review Application</h3>
            <p className="text-sm text-gray-600">{application.storeName} — {application.applicantName}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <CardBody className="space-y-4 p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <h4 className="font-medium">Applicant</h4>
              <p>{application.applicantName}</p>
              <p className="text-xs text-gray-500">CNIC: {application.cnic}</p>
              <p className="text-xs text-gray-500">Phone: {application.phone}</p>
              <p className="text-xs text-gray-500">Email: {application.email}</p>
            </div>

            <div>
              <h4 className="font-medium">Store</h4>
              <p>{application.storeName}</p>
              <p className="text-xs text-gray-500">License: {application.licenseNumber}</p>
              <p className="text-xs text-gray-500">Address: {application.storeAddress}</p>
            </div>
          </div>

          <div>
            <h4 className="font-medium">Documents</h4>
            <div className="flex gap-2 flex-wrap mt-2">
              {application.documents?.cnicCopy ? (
                <img src={application.documents.cnicCopy} alt="cnic" className="w-28 h-20 object-cover rounded" />
              ) : <div className="text-xs text-gray-500">CNIC copy not provided</div>}
              {application.documents?.licenseCopy ? (
                <img src={application.documents.licenseCopy} alt="license" className="w-28 h-20 object-cover rounded" />
              ) : <div className="text-xs text-gray-500">License copy not provided</div>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Rejection reason (optional)</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full mt-2 p-2 border rounded-md text-sm"
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={handleReject} disabled={isProcessing}>
              <Slash className="h-4 w-4 mr-2" />
              Reject
            </Button>
            <Button variant="success" onClick={handleApprove} loading={isProcessing}>
              <Check className="h-4 w-4 mr-2" />
              Approve
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default ApplicationReviewModal;
