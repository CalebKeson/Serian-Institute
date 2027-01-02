// src/pages/Reports/ReferralReport.jsx
// Who sends the most students, and what is owed to them.

import React, { useState } from 'react';
import { Link } from 'react-router';
import { GraduationCap, HandCoins, Trophy, Users, Wallet } from 'lucide-react';
import { Card, Empty, Figures } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import Panel from '../../components/Dashboard/Panel';
import ExportButtons from '../../components/Fees/ExportButtons';
import { PageHeader, Pager, Person, RefreshButton, RowsOutline } from '../../components/Fees/FeesKit';
import { ShareBars } from '../../components/Money/MoneyCharts';
import { Head, MoneyCell, PrintButton } from '../../components/Money/MoneyKit';
import BonusDialog from '../../components/Referral/BonusDialog';
import { referralAPI } from '../../services/referralAPI';
import { BLUE, ORANGE } from '../../utils/chartColors';
import { formatCurrency } from '../../utils/feeFormatter';
import { PAGE, SECONDARY, TABLE, TD } from '../../utils/feesStyles';
import { getType, nameStudents } from '../../utils/referrers';
import { usePages } from '../../utils/usePages';
import { useSection } from '../../utils/useSection';

const load = async () => (await referralAPI.getStats()).data.data;
const EMPTY = 'No students have been sent by a referrer yet';

const exportConfig = {
  title: 'Referral Report',
  columns: [
    { header: 'Name', accessor: 'referrerName' }, { header: 'Type', accessor: 'typeLabel' }, { header: 'Code', accessor: 'referrerCode' },
    { header: 'Students', accessor: 'totalReferrals' },
    { header: 'Earned (KSh)', accessor: 'bonusEarned', type: 'currency' },
    { header: 'Paid (KSh)', accessor: 'bonusPaidTotal', type: 'currency' },
    { header: 'Still to pay (KSh)', accessor: 'bonusOwed', type: 'currency' }
  ],
  summaryFields: [
    { label: 'Students sent', value: 'students', format: 'number' }, { label: 'Earned', value: 'earned', format: 'currency' },
    { label: 'Paid', value: 'paid', format: 'currency' }, { label: 'Still to pay', value: 'owed', format: 'currency' }
  ]
};

const ReferralReport = () => {
  const { data, failed, loading, reload } = useSection(load);
  const [paying, setPaying] = useState(null);
  const ranking = data?.ranking.filter(row => row.totalReferrals || row.bonusPaidTotal) || [];
  const { shown, pager } = usePages(ranking);

  const totals = data?.summary;
  const figure = { isReady: Boolean(data), failed };
  const panel = { data, failed, onRetry: reload, isStale: loading && Boolean(data) };
  const share = totals?.earned ? Math.round(((totals.earned - totals.owed) / totals.earned) * 100) : 0;

  return (
    <div className={PAGE}>
      <PageHeader title="Referral report" note="Who sends students, and what is owed to them">
        <RefreshButton onClick={reload} isLoading={loading} />
        <ExportButtons
          data={ranking.map(row => ({ ...row, typeLabel: getType(row.referrerType) }))} customSummaryData={totals}
          config={exportConfig} filename="referral_report" includeDateRange={false} disabled={!ranking.length}
        />
        <PrintButton />
        <Link to="/referrers" className={`${SECONDARY} no-print`}><Users className="w-4 h-4 mr-2" />Referrers</Link>
      </PageHeader>

      <Figures count={3}>
        <Figure isMain icon={GraduationCap} label="Students sent" value={totals?.students.toLocaleString()} note={`By ${ranking.length} of ${totals?.referrers} referrers`} {...figure} />
        <Figure icon={Trophy} color="bg-emerald-50 text-emerald-700" label="Bonus earned" value={formatCurrency(totals?.earned)} note={totals?.earned ? `${share}% of it is paid` : 'None so far'} {...figure} />
        <Figure
          icon={Wallet} color="bg-orange-50 text-orange-700" label="Still to pay" value={formatCurrency(totals?.owed)}
          note={totals?.peopleOwed ? `To ${totals.peopleOwed} of them` : 'Nobody is owed'} {...figure}
        />
      </Figures>

      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Who sends the most" note="Students sent by each" {...panel}>
          {({ ranking: rows }) => (
            <ShareBars
              color={BLUE} empty={EMPTY} format={nameStudents}
              rows={rows.filter(row => row.totalReferrals).map(row => ({ key: row._id, name: row.referrerName, total: row.totalReferrals }))}
            />
          )}
        </Panel>
        <Panel title="What works best" note="Students sent by each type" {...panel}>
          {({ byType }) => (
            <ShareBars color={ORANGE} empty={EMPTY} format={nameStudents} rows={byType.map(row => ({ key: row.type, name: getType(row.type), total: row.students }))} />
          )}
        </Panel>
      </div>

      {!failed && (
        <Card title="Bonuses" note="What each has earned, and what is left to pay" isFlush>
          {!data ? <RowsOutline rows={4} /> : shown.length ? (
            <>
              <div className="relative overflow-x-auto">
                <table className={TABLE}>
                  <Head titles={['Name', ['Students', 'right'], ['Earned', 'right'], ['Paid', 'right'], ['Still to pay', 'right'], 'Actions']} />
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {shown.map(row => (
                      <tr key={row._id} className="hover:bg-gray-50">
                        <td className={`${TD} pl-5 min-w-52`}><Person name={row.referrerName} note={`${getType(row.referrerType)}${row.isActive ? '' : ' · Inactive'}`} /></td>
                        <MoneyCell className="font-semibold text-gray-900">{row.totalReferrals}</MoneyCell>
                        <MoneyCell>{formatCurrency(row.bonusEarned)}</MoneyCell>
                        <MoneyCell>{formatCurrency(row.bonusPaidTotal)}</MoneyCell>
                        <MoneyCell className={row.bonusOwed ? 'font-medium text-orange-700' : ''}>{formatCurrency(row.bonusOwed)}</MoneyCell>
                        <td className={`${TD} text-right`}>
                          {row.bonusOwed > 0 && (
                            <button type="button" onClick={() => setPaying(row)} className={SECONDARY}><HandCoins className="w-4 h-4 mr-2" />Pay</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager {...pager} />
            </>
          ) : <Empty icon={Trophy} title={EMPTY}>Choose the referrer when you add a student.</Empty>}
        </Card>
      )}

      {paying && <BonusDialog referrer={paying} onClose={() => setPaying(null)} onSaved={() => { setPaying(null); reload(); }} />}
    </div>
  );
};

export default ReferralReport;
