import React, { useState } from 'react';
import { QrCode, Download, Share2, Copy, Check } from 'lucide-react';
import { Button, Card, CardHeader, CardBody } from '../ui';

interface QRCodeGeneratorProps {
  registrationUrl?: string;
}

const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({ 
  registrationUrl = `${window.location.origin}/register/retailer` 
}) => {
  const [copied, setCopied] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const createToken = () => {
    const t = Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
    // store token so validation can be simulated by the public form
    try { localStorage.setItem('retailer_register_token_' + t, JSON.stringify({ createdAt: Date.now() })); } catch (e) { /* ignore */ }
    setToken(t);
    return t;
  };

  // Generate QR code using qr-server API (free service)
  const activeToken = token || '';
  const urlWithToken = activeToken ? `${registrationUrl}?token=${activeToken}` : registrationUrl;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(urlWithToken)}`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const downloadQR = () => {
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = 'retailer-registration-qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shareQR = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Digital Rashan Card Retailer Registration',
          text: 'Register as a retailer partner with Digital Rashan Card',
          url: registrationUrl,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback to copying URL
      copyToClipboard();
    }
  };

  return (
    <Card className="max-w-md mx-auto">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <QrCode className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900">
            Retailer Registration QR Code
          </h3>
        </div>
        <p className="text-sm text-gray-600">
          Share this QR code with potential retailers for quick registration
        </p>
      </CardHeader>

      <CardBody className="space-y-6">
        {/* QR Code Display */}
        <div className="flex justify-center p-6 bg-white border-2 border-gray-200 rounded-xl">
          <img
            src={qrCodeUrl}
            alt="Retailer Registration QR Code"
            className="w-64 h-64"
          />
        </div>

        {/* Registration URL */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Registration URL
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={urlWithToken}
              readOnly
              className="flex-1 px-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={copyToClipboard}
              className="shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
          {copied && (
            <p className="text-xs text-green-600">URL copied to clipboard!</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            variant="ghost"
            onClick={() => {
              const t = createToken();
              // ensure token is shown/copied
              navigator.clipboard?.writeText(`${registrationUrl}?token=${t}`).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="w-full"
          >
            <Copy className="h-4 w-4 mr-2" />
            Create Token & Copy URL
          </Button>
          <Button
            variant="outline"
            onClick={downloadQR}
            className="w-full"
          >
            <Download className="h-4 w-4 mr-2" />
            Download QR
          </Button>
          
          <Button
            variant="default"
            onClick={shareQR}
            className="w-full"
          >
            <Share2 className="h-4 w-4 mr-2" />
            Share QR
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-blue-900 mb-2">How to use:</h4>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• Share the QR code with potential retailers</li>
            <li>• They can scan it with their phone camera</li>
            <li>• Directs them to the registration form</li>
            <li>• Applications will appear in your admin panel</li>
          </ul>
        </div>
      </CardBody>
    </Card>
  );
};

export default QRCodeGenerator;