// src/components/Fees/ChangeFeeModal.jsx
import React, { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { enrollmentAPI } from '../../services/enrollmentAPI';
import { formatCurrency, isAgreedFeeReady } from '../../utils/feeFormatter';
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
    <div className="fixed inset-0 z-50 bg-gray-900/50 overflow-y-auto p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-fee-title"
        className="mx-auto my-6 w-full max-w-lg bg-white rounded-xl shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <h2 id="change-fee-title" className="text-lg font-semibold text-gray-900">Change fee</h2>
            <p className="text-sm text-gray-600 truncate">{studentName}</p>
            <p className="text-xs text-gray-500 truncate">
              {courseName} • {formatCurrency(fee.paid)} paid so far
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 -mr-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          <AgreedFeeFields
            fee={amount}
            reason={reason}
            normalFee={normalFee}
            onFeeChange={setAmount}
            onReasonChange={setReason}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 px-6 py-4 border-t border-gray-200">
          {isAgreed && (
            <button
              type="button"
              onClick={() => save({ agreedFee: null })}
              disabled={saving}
              className="mr-auto px-4 py-2 rounded-lg text-sm font-medium text-purple-700 hover:bg-purple-50 disabled:opacity-50"
            >
              Use the normal fee
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => save({ agreedFee: Number(amount), feeReason: reason })}
            disabled={saving || isNormal || !isAgreedFeeReady(amount, reason)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving…' : 'Save fee'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangeFeeModal;
