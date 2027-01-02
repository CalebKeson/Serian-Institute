// src/components/Referral/ReferralSelector.jsx
// A search box to choose who sent a student, or to add someone new.

import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, X } from 'lucide-react';
import { getErrorMessage } from '../../services/courseListAPI';
import { referralAPI } from '../../services/referralAPI';
import { ICON_BUTTON, LABEL, SECONDARY } from '../../utils/feesStyles';
import { getType, nameStudents } from '../../utils/referrers';
import { useServerList } from '../../utils/useServerList';
import { Person, RowsOutline, SearchBox } from '../Fees/FeesKit';

const ACTIVE = { isActive: 'true' };

const Choices = ({ typed, onChoose }) => {
  const { rows, isReady, failed, search } = useServerList(referralAPI.getReferrers, typed, ACTIVE);
  const [isAdding, setIsAdding] = useState(false);

  const add = async () => {
    setIsAdding(true);
    try {
      const { data } = await referralAPI.create({ referrerName: search, referrerType: 'other', notes: 'Added while registering a student' });
      toast.success(`${search} was added`);
      onChoose(data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsAdding(false);
    }
  };

  if (failed) return <p className="p-4 text-sm text-gray-600">The referrers could not be loaded.</p>;
  if (!isReady) return <RowsOutline rows={3} />;
  if (rows.length) {
    return rows.map(referrer => (
      <button
        key={referrer._id} type="button" onClick={() => onChoose(referrer)}
        className="block w-full px-4 py-3 text-left border-b border-gray-100 last:border-b-0 hover:bg-blue-50"
      >
        <Person name={referrer.referrerName} note={`${getType(referrer.referrerType)} · ${referrer.referrerCode} · ${nameStudents(referrer.totalReferrals)}`} />
      </button>
    ));
  }
  return (
    <div className="p-4 text-center text-sm text-gray-600">
      <p>{search ? `Nobody called "${search}"` : 'There are no referrers yet. Type a name to add one.'}</p>
      {search.length > 1 && (
        <button type="button" onClick={add} disabled={isAdding} className={`${SECONDARY} mt-3`}>
          <UserPlus className="w-4 h-4 mr-2" />{isAdding ? 'Adding…' : 'Add them'}
        </button>
      )}
    </div>
  );
};

/** `value` is the chosen referrer, or null */
const ReferralSelector = ({ value, onChange, label, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const box = useRef(null);

  useEffect(() => {
    const onOutside = (event) => !box.current?.contains(event.target) && setIsOpen(false);
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const choose = ({ referrerName, referrerType, referrerCode }) => {
    setIsOpen(false);
    setTyped('');
    onChange({ referrerName, referrerType, referrerCode });
  };

  return (
    <div ref={box} className="relative" onKeyDown={event => event.key === 'Escape' && setIsOpen(false)}>
      <span className={LABEL}>{label}</span>
      {value ? (
        <div className="flex items-center justify-between gap-3 p-3 border border-gray-200 rounded-lg">
          <Person name={value.referrerName} note={`${getType(value.referrerType)} · ${value.referrerCode}`} />
          <button type="button" onClick={() => onChange(null)} aria-label="Choose someone else" title="Choose someone else" className={ICON_BUTTON}>
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <SearchBox value={typed} onChange={setTyped} placeholder={placeholder} onFocus={() => setIsOpen(true)} />
          {isOpen && (
            <div className="absolute z-10 w-full mt-1 max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
              <Choices typed={typed} onChoose={choose} />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReferralSelector;
