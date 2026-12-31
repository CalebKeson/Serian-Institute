// src/components/Fees/AgreedFeeFields.jsx
import React from 'react';
import { formatCurrency } from '../../utils/feeFormatter';
import { INPUT, LABEL } from '../../utils/feesStyles';

// What one student pays when it is not the normal fee, and why
const AgreedFeeFields = ({ fee, reason, normalFee, onFeeChange, onReasonChange }) => (
  <div className="space-y-4">
    <div>
      <label htmlFor="agreedFee" className={LABEL}>
        Full fee for this student (KSh)
      </label>
      <input
        id="agreedFee"
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        value={fee}
        onChange={(e) => onFeeChange(e.target.value)}
        className={INPUT}
      />
      <p className="mt-1 text-xs text-gray-500">
        The normal fee is {formatCurrency(normalFee)}. If they have paid all they agreed to, enter
        that amount and nothing will be owed.
      </p>
    </div>
    <div>
      <label htmlFor="feeReason" className={LABEL}>
        Reason
      </label>
      <input
        id="feeReason"
        type="text"
        maxLength={200}
        placeholder="For example: joined at the 2025 price"
        value={reason}
        onChange={(e) => onReasonChange(e.target.value)}
        className={INPUT}
      />
    </div>
  </div>
);

export default AgreedFeeFields;
