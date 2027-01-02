// src/components/Verification/CertificateQRCode.jsx

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { createVerificationId } from '../../utils/verification';

/** Opens the page that checks this certificate, such as from a printed one */
const CertificateQRCode = ({ admissionNumber }) => (
  <QRCodeSVG
    value={`${window.location.origin}/verify/${createVerificationId(admissionNumber)}`}
    size={160} level="M" marginSize={2} title={`Checks the certificate ${admissionNumber}`} className="max-w-full h-auto rounded-lg bg-[#fff]"
  />
);

export default CertificateQRCode;
