import React from 'react';
import { Button } from '../ui';
import { useToast } from '../ui/ToastProvider';

type Props = {
  open: boolean;
  email?: string;
  password?: string;
  onClose: () => void;
};

const CredentialsModal: React.FC<Props> = ({ open, email, password, onClose }) => {
  const { show } = useToast();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-40" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-lg p-6 max-w-md w-full z-10">
        <h3 className="text-lg font-semibold mb-2">Retailer Credentials</h3>
        <p className="text-sm text-gray-600 mb-4">Copy these credentials and share with the retailer securely.</p>
        <div className="mb-3">
          <label className="text-xs text-gray-500">Email</label>
          <div className="mt-1 p-2 border rounded bg-gray-50 break-all">{email}</div>
        </div>
        <div className="mb-4">
          <label className="text-xs text-gray-500">Password</label>
          <div className="mt-1 p-2 border rounded bg-gray-50 break-all">{password}</div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => { navigator.clipboard?.writeText(`Email: ${email}\nPassword: ${password}`); show('Copied to clipboard', 'success'); }}>Copy</Button>
        </div>
      </div>
    </div>
  );
};

export default CredentialsModal;
