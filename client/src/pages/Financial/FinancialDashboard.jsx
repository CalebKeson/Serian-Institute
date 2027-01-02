// src/pages/Financial/FinancialDashboard.jsx
// How the college is doing with money, and what needs someone's attention.

import React from 'react';
import { Link } from 'react-router';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CircleCheck, CreditCard, HandCoins, Hourglass, Scale, TrendingDown, TrendingUp, TriangleAlert, Wallet } from 'lucide-react';
import { Figures } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import Panel, { Empty } from '../../components/Dashboard/Panel';
import { PeriodColumns, ShareBars } from '../../components/Money/MoneyCharts';
import ReportPage from '../../components/Money/ReportPage';
import { financialAPI } from '../../services/financialAPI';
import { BLUE, ORANGE } from '../../utils/chartColors';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { formatMoney, getSource } from '../../utils/money';
import { nameEarned } from '../../utils/statements';

const SERIES = [['income', 'Income', BLUE], ['expenses', 'Expenses', ORANGE]];
const expenses = (count) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

const getTasks = ({ steps, overBudget, loansOwed }) => [
  steps.pending.count && [Hourglass, 'text-orange-700 bg-orange-50', `${expenses(steps.pending.count)} to approve`, formatCurrency(steps.pending.total), '/expenses'],
  steps.approved.count && [CreditCard, 'text-blue-700 bg-blue-50', `${expenses(steps.approved.count)} to pay`, formatCurrency(steps.approved.total), '/expenses'],
  ...overBudget.slice(0, 3).map(({ name, budget, spent }) => [
    TriangleAlert, 'text-red-700 bg-red-50', `${name} is over budget`, `${formatCurrency(spent - budget)} over so far this year`, '/financial/budget-vs-actual'
  ]),
  loansOwed > 0 && [HandCoins, 'text-violet-700 bg-violet-50', 'Loans owed to directors', formatCurrency(loansOwed), '/directors']
].filter(Boolean);

const Tasks = ({ data }) => {
  const tasks = getTasks(data);
  if (!tasks.length) {
    return <p className="flex items-center justify-center gap-2 py-8 text-sm text-gray-600"><CircleCheck className="w-5 h-5 text-emerald-600" />Nothing needs attention</p>;
  }
  return (
    <ul className="space-y-1 -mx-2">
      {tasks.map(([icon, color, title, note, to]) => {
        const Icon = icon;
        return (
          <li key={title}>
            <Link to={to} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
              <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}><Icon className="w-4 h-4" /></span>
              <span className="flex-1 min-w-0 text-sm">
                <span className="block font-medium text-gray-900">{title}</span>
                <span className="block text-gray-500">{note}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

const Latest = ({ rows }) => (rows.length ? (
  <ul className="divide-y divide-gray-100">
    {rows.map(({ id, isIncome, date, amount, name, note, source }) => {
      const Icon = isIncome ? ArrowDownLeft : ArrowUpRight;
      return (
        <li key={id} className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3 text-sm">
          <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isIncome ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'}`}><Icon className="w-4 h-4" /></span>
          <span className="flex-1 min-w-0">
            <Link to={`/${isIncome ? 'income' : 'expenses'}/${id}`} className="block truncate font-medium text-gray-900 hover:text-blue-700 hover:underline">{name || getSource(source)}</Link>
            <span className="block truncate text-gray-500">{isIncome ? getSource(source) : note} · {nameDay(date)}</span>
          </span>
          <span className="font-semibold text-gray-900 whitespace-nowrap">{isIncome ? '+' : '-'}{formatCurrency(amount)}</span>
        </li>
      );
    })}
  </ul>
) : <Empty>No money recorded yet</Empty>);

const FinancialDashboard = () => (
  <ReportPage title="Financial dashboard" note="What the college earns, spends and has" load={financialAPI.getOverview}>
    {({ data, figure, panel }) => {
      const totals = data?.profitLoss.totals;
      return (
        <>
          <Figures count={4}>
            <Figure isMain icon={Wallet} label="Money at the end" value={formatMoney(data?.cash.closing)} note={`Began with ${formatMoney(data?.cash.opening)}`} to="/financial/cash-flow" {...figure} />
            <Figure icon={TrendingUp} color="bg-blue-50 text-blue-700" label="Income" value={formatMoney(totals?.income)} note="Without shares and loans" to="/income" {...figure} />
            <Figure icon={TrendingDown} color="bg-orange-50 text-orange-700" label="Expenses" value={formatMoney(totals?.expenses)} note="Approved or paid" to="/expenses" {...figure} />
            <Figure icon={Scale} color="bg-emerald-50 text-emerald-700" label={totals?.profit < 0 ? 'Loss' : 'Profit'} value={formatMoney(Math.abs(totals?.profit))} note="Income less expenses" to="/financial/profit-loss" {...figure} />
          </Figures>
          <div className="grid xl:grid-cols-3 gap-5">
            <Panel title="Income and expenses" outline="bars" link={{ to: '/financial/profit-loss', label: 'Profit and loss' }} className="xl:col-span-2" {...panel}>
              {({ profitLoss }) => <PeriodColumns periods={profitLoss.periods} series={SERIES} extra={[['profit', 'Profit']]} empty="Nothing was earned or spent in this period" />}
            </Panel>
            <Panel title="Needs attention" note="As things are today" {...panel}>{overview => <Tasks data={overview} />}</Panel>
          </div>
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-5">
            <Panel title="Where it came from" {...panel}>
              {({ profitLoss }) => <ShareBars rows={profitLoss.income.map(row => ({ ...row, name: nameEarned(row) }))} color={BLUE} empty="Nothing was received in this period" limit={6} />}
            </Panel>
            <Panel title="Where it went" {...panel}>
              {({ profitLoss }) => <ShareBars rows={profitLoss.expenses} color={ORANGE} empty="Nothing was spent in this period" limit={6} />}
            </Panel>
            <Panel title="Latest money in and out" className="lg:col-span-2 xl:col-span-1" {...panel}>{({ latest }) => <Latest rows={latest} />}</Panel>
          </div>
        </>
      );
    }}
  </ReportPage>
);

export default FinancialDashboard;
