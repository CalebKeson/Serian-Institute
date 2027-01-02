// src/pages/Verification/CheckCertificate.jsx
// Anyone can check that a certificate was given by the college. The number is in
// the address (/verify/SBTC-CP-001-2025), so that a QR code can open the answer.

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AlertTriangle, BadgeCheck, SearchX } from 'lucide-react';
import { Facts } from '../../components/Common/PageKit';
import { Heading, Section } from '../../components/Public/PublicKit';
import SEO from '../../components/SEO/SEO';
import CertificateQRCode from '../../components/Verification/CertificateQRCode';
import { publicAPI } from '../../services/publicAPI';
import { COLLEGE, PHONE, PHONE_LINK, SITE } from '../../utils/college';
import { CARD, INPUT, LABEL, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { createVerificationId } from '../../utils/verification';

const Found = ({ certificate }) => (
  <section aria-label="Certificate" className={`${CARD} overflow-hidden`}>
    <div className="p-5 flex items-center gap-4 bg-emerald-50 border-b border-gray-200">
      <BadgeCheck className="w-10 h-10 flex-shrink-0 text-emerald-700" />
      <div>
        <h2 className="text-xl font-semibold text-gray-900">This certificate is genuine</h2>
        <p className="text-base text-gray-700">It was given by {COLLEGE}.</p>
      </div>
    </div>
    <div className="p-5 sm:p-6 flex flex-col sm:flex-row gap-6">
      <div className="flex-1 min-w-0">
        <Facts
          items={[
            ['Name', certificate.name], ['Number', certificate.admissionNumber],
            ['Course', certificate.course], ['Finished', certificate.completedDate ? formatDay(certificate.completedDate) : 'Not recorded'],
            ...(certificate.certification ? [['Certified by', certificate.certification === 'Institutional' ? 'The college' : certificate.certification]] : [])
          ]}
        />
        <p className="mt-5 text-sm text-gray-600">Only the first name is shown in full, to protect our students. Compare it with the certificate you have.</p>
      </div>
      <div className="w-40 flex-shrink-0">
        <CertificateQRCode admissionNumber={certificate.admissionNumber} />
        <p className="mt-2 text-sm text-gray-600">Scan to open this page</p>
      </div>
    </div>
  </section>
);

const NotFound = ({ number }) => (
  <section aria-label="Certificate" className={`${CARD} p-5 sm:p-6 flex items-start gap-4`}>
    <SearchX className="w-10 h-10 flex-shrink-0 text-orange-700" />
    <div className="min-w-0">
      <h2 className="text-xl font-semibold text-gray-900">We have no certificate with this number</h2>
      <p className="mt-1 text-base font-medium text-gray-900 break-all">{number}</p>
      <p className="mt-2 text-base text-gray-600">
        Check that it is typed as it is on the certificate. If it is, call us on <a href={PHONE_LINK} className="font-medium text-blue-700 hover:underline">{PHONE}</a> before you accept the certificate.
      </p>
    </div>
  </section>
);

const Failed = ({ onRetry }) => (
  <section aria-label="Certificate" className={`${CARD} p-5 sm:p-6 flex items-start gap-4`}>
    <AlertTriangle className="w-8 h-8 flex-shrink-0 text-orange-700" />
    <div>
      <h2 className="text-xl font-semibold text-gray-900">We could not check it just now</h2>
      <p className="mt-1 text-base text-gray-600">This says nothing about the certificate. Please try again.</p>
      <button type="button" onClick={onRetry} className={`${SECONDARY} mt-4`}>Try again</button>
    </div>
  </section>
);

const Answer = ({ id }) => {
  const [answer, setAnswer] = useState({}); // { certificate } or { problem }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setAnswer({});
    publicAPI.checkCertificate(id)
      .then(certificate => isCurrent && setAnswer({ certificate }))
      .catch(error => isCurrent && setAnswer({ problem: error.response?.status === 404 ? 'missing' : 'failed' }));
    return () => { isCurrent = false; };
  }, [id, attempt]);

  if (answer.certificate) return <Found certificate={answer.certificate} />;
  if (answer.problem === 'missing') return <NotFound number={id.replace(/-/g, '/')} />;
  if (answer.problem) return <Failed onRetry={() => setAttempt(count => count + 1)} />;
  return <div role="status" className="h-64 rounded-2xl bg-gray-200 animate-pulse"><span className="sr-only">Checking the certificate</span></div>;
};

const CheckCertificate = () => {
  const navigate = useNavigate();
  const id = createVerificationId(useParams().verificationId || '');
  const [typed, setTyped] = useState(id.replace(/-/g, '/'));
  const [error, setError] = useState('');

  const check = (submit) => {
    submit.preventDefault();
    if (!typed.trim()) return setError('Type the number on the certificate.');
    setError('');
    navigate(`/verify/${encodeURIComponent(createVerificationId(typed))}`);
  };

  return (
    <Section label="Check a certificate" className="!max-w-4xl w-full">
      <SEO title="Check a certificate" url={`${SITE}/verify`} description={`Check that a certificate was given by ${COLLEGE}.`} />
      <Heading isPage title="Check a certificate" note="Type the number on the certificate to see whether we gave it." />
      <form onSubmit={check} noValidate className={`${CARD} mt-8 p-5 sm:p-6`}>
        <label htmlFor="number" className={LABEL}>Number on the certificate</label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="number" value={typed} onChange={event => { setTyped(event.target.value); setError(''); }} placeholder="SBTC/CP/001/2025" autoComplete="off" spellCheck="false"
            aria-invalid={error ? true : undefined} aria-describedby={error ? 'number-note' : undefined} className={`${INPUT} !h-12 !text-base uppercase placeholder:normal-case`}
          />
          <button type="submit" className={`${PRIMARY} !h-12 !text-base !px-8`}>Check</button>
        </div>
        {error && <p id="number-note" className="mt-1 text-sm text-red-600">{error}</p>}
      </form>
      <div className="mt-5" aria-live="polite">
        {id ? <Answer key={id} id={id} /> : (
          <p className="text-base text-gray-600">Checking for an employer or a college? <Link to="/contact" className="font-medium text-blue-700 hover:underline">Ask us</Link> if you need more than this page shows.</p>
        )}
      </div>
    </Section>
  );
};

/* A new number is a new page, so that the box shows it */
const CheckCertificatePage = () => <CheckCertificate key={useParams().verificationId || ''} />;

export default CheckCertificatePage;
