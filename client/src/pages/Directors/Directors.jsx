// src/pages/Directors/Directors.jsx
// The directors, what each put in, and what the college still owes them.

import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Edit, Eye, HandCoins, Landmark, Plus, TrendingUp, Undo2, Users } from 'lucide-react';
import { Badge, Empty, Figures, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import ExportButtons from '../../components/Fees/ExportButtons';
import { LoadFailed, PageHeader, Pager, Person, RowsOutline, SearchBox } from '../../components/Fees/FeesKit';
import DirectorMoney from '../../components/Money/DirectorMoney';
import { Filter, Head, MoneyCell } from '../../components/Money/MoneyKit';
import { directorAPI } from '../../services/directorAPI';
import { formatCurrency } from '../../utils/feeFormatter';
import { CARD, ICON_BUTTON, PAGE, PRIMARY, TABLE, TD } from '../../utils/feesStyles';
import { getActive, getKind, getLabel, getMethod, ROLES } from '../../utils/money';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';

const KINDS = ['equity', 'loan', 'donation', 'repayment', 'dividend'].map(kind => [kind, getKind(kind).label]);

const directorConfig = {
  title: 'Directors Report',
  columns: [
    { header: 'Name', accessor: 'name' }, { header: 'Role', accessor: 'roleLabel' },
    { header: 'Share', accessor: 'shareholding', type: 'percentage' },
    { header: 'Put in (KSh)', accessor: 'invested', type: 'currency' },
    { header: 'Loans paid back (KSh)', accessor: 'repaid', type: 'currency' },
    { header: 'Dividends (KSh)', accessor: 'dividends', type: 'currency' },
    { header: 'Still owed (KSh)', accessor: 'owed', type: 'currency' },
    { header: 'Phone', accessor: 'phone', optional: true }, { header: 'Email', accessor: 'email', optional: true }
  ]
};
const moneyConfig = {
  title: 'Money In and Out for Directors',
  columns: [
    { header: 'Date', accessor: 'date', type: 'date' }, { header: 'Director', accessor: 'directorName' },
    { header: 'What it was', accessor: 'kindLabel' },
    { header: 'Money in (KSh)', accessor: 'in', type: 'currency' }, { header: 'Money out (KSh)', accessor: 'out', type: 'currency' },
    { header: 'Paid by', accessor: 'methodLabel' }, { header: 'Reference', accessor: 'reference' }
  ]
};

const load = async () => (await directorAPI.getDirectors()).data;
const has = (text, ...values) => values.some(value => value?.toLowerCase().includes(text.trim().toLowerCase()));

const DirectorTable = ({ directors }) => (
  <div className="relative overflow-x-auto">
    <table className={TABLE}>
      <Head titles={['Director', 'Role', ['Share', 'right'], ['Put in', 'right'], ['Paid back', 'right'], ['Still owed', 'right'], 'Status', 'Actions']} />
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {directors.map(({ _id, name, phone, role, shareholding, money, isActive }) => (
          <tr key={_id} className="hover:bg-gray-50">
            <td className={`${TD} pl-5 min-w-52`}>
              <Link to={`/directors/${_id}`} className="hover:underline"><Person name={name} note={phone} /></Link>
            </td>
            <td className={TD}>{getLabel(ROLES, role)}</td>
            <MoneyCell>{shareholding}%</MoneyCell>
            <MoneyCell className="font-semibold text-gray-900">{formatCurrency(money.invested)}</MoneyCell>
            <MoneyCell>{formatCurrency(money.repaid)}</MoneyCell>
            <MoneyCell className={money.owed ? 'font-medium text-orange-700' : ''}>{formatCurrency(money.owed)}</MoneyCell>
            <td className={TD}><Badge {...getActive(isActive)} /></td>
            <td className={`${TD} text-right whitespace-nowrap`}>
              <Link to={`/directors/${_id}`} aria-label={`Open ${name}`} title="Open" className={ICON_BUTTON}><Eye className="w-4 h-4" /></Link>
              <Link to={`/directors/edit/${_id}`} aria-label={`Edit ${name}`} title="Edit" className={ICON_BUTTON}><Edit className="w-4 h-4" /></Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Directors = () => {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'investments' ? 'investments' : 'list';
  const [typed, setTyped] = useState('');
  const [kind, setKind] = useState('');
  const { data, failed, reload } = useSection(load);

  const directors = data?.data || [];
  const sum = (field) => directors.reduce((total, director) => total + director.money[field], 0);
  const active = directors.filter(director => director.isActive).length;
  const figure = { isReady: Boolean(data), failed };

  const people = directors.filter(({ name, email, phone }) => has(typed, name, email, phone));
  const money = (data?.money || []).filter(row => (!kind || row.kind === kind) && has(typed, row.directorName, row.reference, row.description));
  const pages = usePages(tab === 'list' ? people : money, `${tab}|${typed}|${kind}`);
  const isEmpty = !(tab === 'list' ? directors : data?.money)?.length;

  const show = (key) => setParams(key === 'list' ? {} : { tab: key }, { replace: true });
  const exported = tab === 'list'
    ? { config: directorConfig, filename: 'directors', data: people.map(({ money: totals, ...director }) => ({ ...director, ...totals, roleLabel: getLabel(ROLES, director.role) })) }
    : {
      config: moneyConfig, filename: 'director_money',
      data: money.map(row => ({
        ...row, kindLabel: getKind(row.kind).label, methodLabel: getMethod(row.method), in: row.isIn ? row.amount : 0, out: row.isIn ? 0 : row.amount
      }))
    };

  return (
    <div className={PAGE}>
      <PageHeader title="Directors" note="What they put in, and what the college owes them">
        <Link to="/directors/add" className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add director</Link>
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={Landmark} label="Put in" value={formatCurrency(sum('invested'))} note="Shares, loans and gifts" {...figure} />
        <Figure icon={HandCoins} color="bg-orange-50 text-orange-700" label="Still owed" value={formatCurrency(sum('owed'))} note="Loans not paid back" {...figure} />
        <Figure icon={Undo2} color="bg-emerald-50 text-emerald-700" label="Paid back" value={formatCurrency(sum('repaid'))} note="Of the loans" {...figure} />
        <Figure icon={Users} color="bg-blue-50 text-blue-700" label="Directors" value={directors.length} note={`${active} active`} {...figure} />
      </Figures>

      <Tabs label="Parts of the page" active={tab} onChange={show} tabs={[['list', 'All directors'], ['investments', 'Money in and out']]} />

      {failed ? <LoadFailed onRetry={reload}>The directors could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label={tab === 'list' ? 'Directors' : 'Money in and out'}>
          <div className="p-5 flex flex-col sm:flex-row sm:flex-wrap gap-2">
            <SearchBox value={typed} onChange={setTyped} placeholder={tab === 'list' ? 'Search name, phone or email' : 'Search director or reference'} className="w-full sm:w-80" />
            {tab === 'investments' && <Filter label="Everything" value={kind} onChange={setKind} options={KINDS} />}
            <div className="sm:ml-auto"><ExportButtons {...exported} includeDateRange={false} disabled={!exported.data.length} /></div>
          </div>
          {!data ? <RowsOutline /> : pages.shown.length ? (
            <>
              {tab === 'list' ? <DirectorTable directors={pages.shown} /> : <DirectorMoney rows={pages.shown} />}
              <Pager {...pages.pager} />
            </>
          ) : tab === 'list' ? (
            <Empty icon={Users} title={isEmpty ? 'No directors yet' : 'No directors match'}>{isEmpty ? 'Add the first one to begin.' : 'Try another name.'}</Empty>
          ) : (
            <Empty icon={TrendingUp} title={isEmpty ? 'Nothing recorded yet' : 'Nothing matches'}>
              {isEmpty ? 'Open a director to record an investment.' : 'Try another name or kind.'}
            </Empty>
          )}
        </section>
      )}
    </div>
  );
};

export default Directors;
