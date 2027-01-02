// src/pages/Income/IncomeDetails.jsx

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { Edit, Trash2 } from 'lucide-react';
import { Badge, Card, ConfirmDelete, Facts, NotFound, ProfileOutline } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import { PrintButton } from '../../components/Money/MoneyKit';
import { getErrorMessage } from '../../services/courseListAPI';
import { incomeAPI } from '../../services/incomeAPI';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { DONORS, getIncomeStatus, getKind, getLabel, getMethod, getPayer, getSource, TERMS } from '../../utils/money';
import { useSection } from '../../utils/useSection';

const LINK = 'text-blue-600 hover:text-blue-800 hover:underline';

// What only some sources have
const getExtra = (income) => ({
  fees: [
    ['Student', income.studentId && <Link to={`/fees/student/${income.studentId._id}`} className={LINK}>{getPayer(income)}</Link>],
    ['Course', income.courseId?.name]
  ],
  director_investment: [
    ['Director', income.directorId && <Link to={`/directors/${income.directorId._id}`} className={LINK}>{income.directorId.name}</Link>],
    ['What it is', getKind(income.investmentType).label],
    ...(income.investmentType === 'donation' ? [] : [['Paid back as', getLabel(TERMS, income.repaymentTerms)]]),
    ...(income.interestRate ? [['Interest a year', `${income.interestRate}%`]] : [])
  ],
  grant: [
    ['Given by', income.donorName], ['They are', getLabel(DONORS, income.donorType)],
    ['Grant reference', income.grantReference], ['Grant period', income.grantPeriod]
  ],
  donation: [['Given by', income.donorName], ['They are', getLabel(DONORS, income.donorType)]]
}[income.sourceType] || []);

const IncomeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { data: income, failed } = useSection(useCallback(async () => (await incomeAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate('/income');

  if (failed) return <NotFound title="This income could not be opened" to="/income" linkText="Back to income" />;
  if (income?._id !== id) return <ProfileOutline title="Income" onBack={goBack} />;

  const isFees = income.sourceType === 'fees';
  const canChange = !isFees && !income.allocatedAmount;
  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await incomeAPI.remove(id);
      toast.success('Income deleted');
      navigate('/income', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsBusy(false);
    }
  };

  return (
    <div className={PAGE}>
      <PageHeader
        title={formatCurrency(income.amount)} onBack={goBack}
        note={<span className="flex flex-wrap items-center gap-2">From {getPayer(income)}<Badge {...getIncomeStatus(income.status)} /></span>}
      >
        <PrintButton />
        {canChange && (
          <>
            <button type="button" onClick={() => setIsDeleting(true)} className={SECONDARY}><Trash2 className="w-4 h-4 mr-2" />Delete</button>
            <Link to={`/income/edit/${id}`} className={`${PRIMARY} no-print`}><Edit className="w-4 h-4 mr-2" />Edit</Link>
          </>
        )}
      </PageHeader>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <Card title="Details" className="lg:col-span-2">
          <Facts
            items={[
              ['Number', income.transactionNumber],
              ['Source', getSource(income.sourceType)],
              ...getExtra(income),
              ['Date', nameDay(income.incomeDate)],
              ['Paid by', getMethod(income.paymentMethod)],
              ['Reference', income.reference],
              ['Recorded by', income.recordedBy?.name],
              ...(income.description ? [['Description', income.description]] : []),
              ...(income.notes ? [['Notes', income.notes]] : [])
            ]}
          />
          {isFees && (
            <p className="mt-5 pt-4 border-t border-gray-100 text-sm text-gray-600 no-print">
              This came from a student payment. Change the payment and this follows.
            </p>
          )}
        </Card>
        <Card title="Expenses it paid for" note={income.allocatedAmount > 0 ? `${formatCurrency(income.unallocatedAmount)} not matched` : undefined}>
          {income.usedFor.length ? (
            <ul className="divide-y divide-gray-100 text-sm">
              {income.usedFor.map(expense => (
                <li key={expense._id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <Link to={`/expenses/${expense._id}`} className={`font-medium ${LINK}`}>{expense.vendor}</Link>
                    <span className="block text-gray-500">{nameDay(expense.paymentDate)}</span>
                  </span>
                  <span className="font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(expense.amount)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-gray-500">None matched. You can choose this money when you pay an expense.</p>}
        </Card>
      </div>

      {isDeleting && (
        <ConfirmDelete title="Delete income" isBusy={isBusy} onCancel={() => setIsDeleting(false)} onConfirm={handleDelete}>
          <p>Delete {formatCurrency(income.amount)} from <strong>{getPayer(income)}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default IncomeDetails;
