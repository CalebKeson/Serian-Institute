// src/components/Fees/ChangeFeeModal.jsx
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { formatCurrency, isAgreedFeeReady } from '../../utils/feeFormatter';
import { PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { Dialog } from '../Common/PageKit';
import AgreedFeeFields from './AgreedFeeFields';

// Lets the admin set what one student pays for one course.
// fee: { price, normalPrice, feeReason, paid }
const ChangeFeeModal = ({ studentId, courseId, studentName, courseName, fee, onSaved, onClose }) => {
  const [amount, setAmount] = useState(String(fee.price));
  const [reason, setReason] = useState(fee.feeReason || '');
  const [saving, setSaving] = useState(false);

  const isAgreed = fee.normalPrice !== undefined;
  const normalFee = fee.normalPrice ?? fee.price;
  const isNormal = Number(amount) === normalFee;

  const save = async (agreed) => {
    setSaving(true);
    const result = await enrollmentAPI.updateCourseFee({ studentId, courseId, ...agreed });
    setSaving(false);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(`Fee is now ${formatCurrency(result.data.price)}`);
    onSaved();
  };

  return (
    <Dialog
      title="Change fee" note={`${studentName} · ${courseName} · ${formatCurrency(fee.paid)} paid so far`} onClose={onClose} width="max-w-lg"
      footer={(
        <>
          {isAgreed && (
            <button type="button" onClick={() => save({ agreedFee: null })} disabled={saving} className={`${SECONDARY} mr-auto`}>Use the normal fee</button>
          )}
          <button type="button" onClick={onClose} className={SECONDARY}>Cancel</button>
          <button
            type="button" onClick={() => save({ agreedFee: Number(amount), feeReason: reason })}
            disabled={saving || isNormal || !isAgreedFeeReady(amount, reason)} className={PRIMARY}
          >
            {saving ? 'Saving…' : 'Save fee'}
          </button>
        </>
      )}
    >
      <AgreedFeeFields fee={amount} reason={reason} normalFee={normalFee} onFeeChange={setAmount} onReasonChange={setReason} />
    </Dialog>
  );
};

export default ChangeFeeModal;
