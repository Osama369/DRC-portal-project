import React from 'react';
import CitizenRegistrationForm from '../../components/retailer/CitizenRegistrationForm';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';

const RetailerRegisterPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Register Citizen</h1>
        <p className="mt-1 text-sm text-gray-600">Register a new citizen (retailer-assisted).</p>
      </div>

      <CitizenRegistrationForm inline onClose={() => navigate('/retailer/dashboard')} registeredBy={user?.email || user?.id} />
    </div>
  );
};

export default RetailerRegisterPage;
