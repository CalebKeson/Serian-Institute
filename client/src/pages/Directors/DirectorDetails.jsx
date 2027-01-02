// src/pages/Directors/DirectorDetails.jsx

import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { CreditCard, Edit, HandCoins, Landmark, Plus, Trash2, TrendingUp, Undo2 } from 'lucide-react';
import { Badge, Card, ConfirmDelete, Empty, Facts, Figures, NotFound, ProfileOutline } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import { PageHeader } from '../../components/Fees/FeesKit';
import DirectorMoney from '../../components/Money/DirectorMoney';
import RepaymentDialog from '../../components/Money/RepaymentDialog';
import { getErrorMessage } from '../../services/courseListAPI';
import { directorAPI } from '../../services/directorAPI';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { PAGE, PRIMARY, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getActive, getLabel, ROLES } from '../../utils/money';
import { useSection } from '../../utils/useSection';

const DirectorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isPaying, setIsPaying] = useState(false);
  const [removing, setRemoving] = useState(null); // a payment to them
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const { data: director, failed, reload } = useSection(useCallback(async () => (await directorAPI.getOne(id)).data.data, [id]));
  const goBack = () => navigate('/directors');

  if (failed) return <NotFound title="This director could not be opened" to="/directors" linkText="Back to directors" />;
  if (director?._id !== id) return <ProfileOutline title="Director" onBack={goBack} />;

  const { money, history, address = {} } = director;
  const run = async (request, message, done) => {
    setIsBusy(true);
    try {
      await request();
      toast.success(message);
      done();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };
  const handleRemove = () => run(() => directorAPI.removeRepayment(id, removing._id), 'Payment removed', () => { setRemoving(null); reload(); });
  const handleDelete = () => run(() => directorAPI.remove(id), 'Director deleted', () => navigate('/directors', { replace: true }));

  return (
    <div className={PAGE}>
      <PageHeader
        title={director.name} onBack={goBack}
        note={<span className="flex flex-wrap items-center gap-2">{getLabel(ROLES, director.role)}<Badge {...getActive(director.isActive)} /></span>}
      >
        {!history.length && !money.repaid && (
          <button type="button" onClick={() => setIsDeleting(true)} className={SECONDARY}><Trash2 className="w-4 h-4 mr-2" />Delete</button>
        )}
        <Link to={`/directors/edit/${id}`} className={SECONDARY}><Edit className="w-4 h-4 mr-2" />Edit</Link>
        <button type="button" onClick={() => setIsPaying(true)} className={SECONDARY}><CreditCard className="w-4 h-4 mr-2" />Record payment to them</button>
        {director.isActive && <Link to={`/income/record?director=${id}`} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Record investment</Link>}
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={Landmark} label="Put in" value={formatCurrency(money.invested)} note="Shares, loans and gifts" />
        <Figure icon={HandCoins} color="bg-orange-50 text-orange-700" label="Owed to them" value={formatCurrency(money.owed)} note={`Of ${formatCurrency(money.loans)} lent`} />
        <Figure icon={Undo2} color="bg-emerald-50 text-emerald-700" label="Loans paid back" value={formatCurrency(money.repaid)} note="Without interest" />
        <Figure icon={TrendingUp} color="bg-violet-50 text-violet-700" label="Dividends" value={formatCurrency(money.dividends)} note="Paid to them" />
      </Figures>

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <Card title="Money in and out" isFlush className="xl:col-span-2 min-w-0">
          {history.length ? <DirectorMoney rows={history} isOne onRemove={setRemoving} /> : (
            <Empty icon={Landmark} title="Nothing recorded yet">Their investments and what they are paid appear here.</Empty>
          )}
        </Card>
        <Card title="Details">
          <Facts
            columns="sm:grid-cols-2 xl:grid-cols-1"
            items={[
              ['Email', director.email], ['Phone', director.phone],
              ['Share of the college', `${director.shareholding}%`],
              ['Address', [address.street, address.city, address.state, address.zipCode].filter(Boolean).join(', ')],
              ['Added', formatDay(director.createdAt)],
              ...(director.notes ? [['Notes', director.notes]] : [])
            ]}
          />
        </Card>
      </div>

      {isPaying && <RepaymentDialog director={director} onClose={() => setIsPaying(false)} onSaved={reload} />}
      {removing && (
        <ConfirmDelete title="Remove payment" isBusy={isBusy} onCancel={() => setRemoving(null)} onConfirm={handleRemove}>
          <p>Remove {formatCurrency(removing.amount)} paid to <strong>{director.name}</strong> on {nameDay(removing.date)}? This cannot be undone.</p>
        </ConfirmDelete>
      )}
      {isDeleting && (
        <ConfirmDelete title="Delete director" isBusy={isBusy} onCancel={() => setIsDeleting(false)} onConfirm={handleDelete}>
          <p>Delete <strong>{director.name}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default DirectorDetails;
