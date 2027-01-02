// src/pages/Referrals/ReferrerManagement.jsx
// Everyone who sends students to the college, and the bonuses they have earned.

import React, { useState } from 'react';
import { Link } from 'react-router';
import toast from 'react-hot-toast';
import { BarChart3, Edit, Eye, GraduationCap, HandCoins, Plus, Trash2, Trophy, Users, Wallet } from 'lucide-react';
import { Badge, ConfirmDelete, Empty, Figures, ServerPager } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import ExportButtons from '../../components/Fees/ExportButtons';
import { LoadFailed, PageHeader, Person, RowsOutline, SearchBox, SortHeading } from '../../components/Fees/FeesKit';
import { Filter, MoneyCell } from '../../components/Money/MoneyKit';
import BonusDialog from '../../components/Referral/BonusDialog';
import ReferrerDetails from '../../components/Referral/ReferrerDetails';
import ReferrerForm from '../../components/Referral/ReferrerForm';
import { getErrorMessage } from '../../services/courseListAPI';
import { referralAPI } from '../../services/referralAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, ICON_BUTTON, PAGE, PRIMARY, SECONDARY, TABLE, TD, TH } from '../../utils/feesStyles';
import { getActive } from '../../utils/money';
import { getType, TYPES } from '../../utils/referrers';
import { useServerList } from '../../utils/useServerList';

const exportConfig = {
  title: 'Referrers',
  columns: [
    { header: 'Name', accessor: 'referrerName' }, { header: 'Type', accessor: 'typeLabel' }, { header: 'Code', accessor: 'referrerCode' },
    { header: 'Phone', accessor: 'referrerContact' }, { header: 'Email', accessor: 'referrerEmail', optional: true },
    { header: 'Students', accessor: 'totalReferrals' },
    { header: 'Bonus each (KSh)', accessor: 'bonusPerStudent', type: 'currency' },
    { header: 'Earned (KSh)', accessor: 'bonusEarned', type: 'currency' },
    { header: 'Paid (KSh)', accessor: 'bonusPaidTotal', type: 'currency' },
    { header: 'Still to pay (KSh)', accessor: 'bonusOwed', type: 'currency' },
    { header: 'Status', accessor: 'statusLabel' }
  ]
};

const Row = ({ referrer, onOpen }) => {
  const { referrerName, totalReferrals, bonusOwed } = referrer;
  const action = (kind, icon, title, label) => {
    const Icon = icon;
    return (
      <button type="button" onClick={() => onOpen(kind, referrer)} aria-label={`${label} ${referrerName}`} title={title} className={ICON_BUTTON}>
        <Icon className="w-4 h-4" />
      </button>
    );
  };
  return (
    <tr className="hover:bg-gray-50">
      <td className={`${TD} pl-5 min-w-52`}>
        <button type="button" onClick={() => onOpen('details', referrer)} className="text-left hover:underline">
          <Person name={referrerName} note={referrer.referrerContact || referrer.referrerEmail || 'No contact given'} />
        </button>
      </td>
      <td className={TD}>{getType(referrer.referrerType)}<span className="block text-xs text-gray-500">{referrer.referrerCode}</span></td>
      <MoneyCell className="font-semibold text-gray-900">{totalReferrals}</MoneyCell>
      <MoneyCell>{formatCurrency(referrer.bonusEarned)}</MoneyCell>
      <MoneyCell className={bonusOwed ? 'font-medium text-orange-700' : ''}>{formatCurrency(bonusOwed)}</MoneyCell>
      <td className={TD}><Badge {...getActive(referrer.isActive)} /></td>
      <td className={`${TD} text-right whitespace-nowrap`}>
        {bonusOwed > 0 && action('pay', HandCoins, 'Record a bonus payment', 'Record a bonus payment for')}
        {action('details', Eye, 'Open', 'Open')}
        {action('edit', Edit, 'Change', 'Change')}
        {!totalReferrals && !referrer.bonusPayments?.length && action('delete', Trash2, 'Delete', 'Delete')}
      </td>
    </tr>
  );
};

const ReferrerManagement = () => {
  const [typed, setTyped] = useState('');
  const [type, setType] = useState('');
  const [isActive, setIsActive] = useState('');
  const [sort, setSort] = useState({ key: 'totalReferrals', isDown: true });
  const [open, setOpen] = useState(null); // { kind, referrer }
  const [isBusy, setIsBusy] = useState(false);

  const filters = { type, isActive, sortBy: sort.key, sortOrder: sort.isDown ? 'desc' : 'asc' };
  const { rows, answer, pagination, isReady, failed, loading, reload, search, onPage } = useServerList(referralAPI.getReferrers, typed, filters);
  const totals = answer?.summary;
  const figure = { isReady, failed };
  const isFiltered = Boolean(search || type || isActive);

  const close = () => setOpen(null);
  const finish = () => { close(); reload(); };
  const show = (kind, referrer) => setOpen({ kind, referrer });

  // Everyone who matches, not only the page on screen
  const loadExport = async () => {
    const { data } = await referralAPI.getReferrers({ ...filters, search, limit: Math.max(1, pagination.results) });
    return data.data.map(row => ({ ...row, typeLabel: getType(row.referrerType), statusLabel: getActive(row.isActive).label }));
  };

  const remove = async () => {
    setIsBusy(true);
    try {
      await referralAPI.remove(open.referrer._id);
      toast.success('Referrer deleted');
      finish();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Referrers" note="The people and places that send students to the college">
        <Link to="/referral-report" className={SECONDARY}><BarChart3 className="w-4 h-4 mr-2" />Report</Link>
        <button type="button" onClick={() => show('add')} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add referrer</button>
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={GraduationCap} label="Students sent" value={totals?.students.toLocaleString()} note="By everyone here" {...figure} />
        <Figure icon={Users} color="bg-blue-50 text-blue-700" label="Referrers" value={totals?.referrers.toLocaleString()} note={`${totals?.active} active`} {...figure} />
        <Figure icon={Trophy} color="bg-emerald-50 text-emerald-700" label="Bonus earned" value={formatCurrency(totals?.earned)} note={`${formatCurrency(totals?.paid)} paid`} {...figure} />
        <Figure
          icon={Wallet} color="bg-orange-50 text-orange-700" label="Still to pay" value={formatCurrency(totals?.owed)}
          note={totals?.peopleOwed ? `To ${totals.peopleOwed} of them` : 'Nobody is owed'} {...figure}
        />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The referrers could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Referrers" aria-busy={loading}>
          <div className="p-5 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name, code or phone" className="w-full sm:w-72" />
            <Filter label="All types" value={type} onChange={setType} options={TYPES} />
            <Filter label="Active or not" value={isActive} onChange={setIsActive} options={[['true', 'Active'], ['false', 'Inactive']]} />
            <div className="sm:ml-auto"><ExportButtons loadData={loadExport} config={exportConfig} filename="referrers" includeDateRange={false} disabled={!pagination.results} /></div>
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <div className="relative overflow-x-auto">
                <table className={TABLE}>
                  <thead className="border-y border-gray-100 bg-gray-50">
                    <tr>
                      <SortHeading label="Name" field="referrerName" sort={sort} onSort={setSort} className="pl-5" />
                      <th scope="col" className={TH}>Type</th>
                      <SortHeading label="Students" field="totalReferrals" sort={sort} onSort={setSort} isRight />
                      <SortHeading label="Bonus earned" field="bonusEarned" sort={sort} onSort={setSort} isRight />
                      <th scope="col" className={`${TH} !text-right`}>Still to pay</th>
                      <th scope="col" className={TH}>Status</th>
                      <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {rows.map(referrer => <Row key={referrer._id} referrer={referrer} onOpen={show} />)}
                  </tbody>
                </table>
              </div>
              <ServerPager pagination={pagination} onPage={onPage} noun="referrers" />
            </div>
          ) : (
            <Empty icon={Users} title={isFiltered ? 'No referrers match' : 'No referrers yet'}>
              {isFiltered ? 'Try another name or type.' : 'Add the first one, then choose them when you add a student.'}
            </Empty>
          )}
        </section>
      )}

      {open?.kind === 'add' && <ReferrerForm onClose={close} onSaved={finish} />}
      {open?.kind === 'edit' && <ReferrerForm referrer={open.referrer} onClose={close} onSaved={finish} />}
      {open?.kind === 'pay' && <BonusDialog referrer={open.referrer} onClose={close} onSaved={finish} />}
      {open?.kind === 'details' && (
        <ReferrerDetails referrer={open.referrer} onClose={close} onPay={() => show('pay', open.referrer)} onChanged={finish} />
      )}
      {open?.kind === 'delete' && (
        <ConfirmDelete title="Delete referrer" isBusy={isBusy} onCancel={close} onConfirm={remove}>
          <p>Delete <strong>{open.referrer.referrerName}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default ReferrerManagement;
