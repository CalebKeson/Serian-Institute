// src/pages/Financial/FinancialStatements.jsx
// The three statements together, ready to print.

import React from 'react';
import Panel from '../../components/Dashboard/Panel';
import ExportButtons from '../../components/Fees/ExportButtons';
import ReportPage from '../../components/Money/ReportPage';
import Statement from '../../components/Money/Statement';
import { financialAPI } from '../../services/financialAPI';
import { nameDay } from '../../utils/days';
import { formatCurrency } from '../../utils/feeFormatter';
import { getBalanceLines, getCashLines, getProfitLines } from '../../utils/statements';

const exportConfig = {
  title: 'Financial Statements',
  columns: [
    { header: 'Statement', accessor: 'statement' }, { header: 'Line', accessor: 'line' },
    { header: 'Amount (KSh)', accessor: 'amount', type: 'currency' }
  ]
};

const getRows = ({ profitLoss, cashFlow, balance }) => [
  ['Profit and loss', getProfitLines(profitLoss)], ['Cash flow', getCashLines(cashFlow)], ['Balance sheet', getBalanceLines(balance)]
].flatMap(([statement, lines]) => lines.filter(([, amount]) => amount !== null).map(([line, amount]) => ({ statement, line, amount })));

const FinancialStatements = () => (
  <ReportPage
    title="Financial statements" note="Profit and loss, cash flow and balance sheet" load={financialAPI.getStatements} hasGroups={false}
    renderActions={({ data, range }) => (
      <ExportButtons data={getRows(data)} config={exportConfig} filename={`financial_statements_${range.startDate}_to_${range.endDate}`} />
    )}
  >
    {({ panel, range }) => (
      <div className="grid lg:grid-cols-2 2xl:grid-cols-3 gap-5 items-start">
        <Panel title="Profit and loss" note="Earned less spent" {...panel}>{data => <Statement lines={getProfitLines(data.profitLoss)} />}</Panel>
        <Panel title="Cash flow" note="Money in and out" {...panel}>{data => <Statement lines={getCashLines(data.cashFlow)} />}</Panel>
        <Panel title="Balance sheet" note={range.endDate && `At the end of ${nameDay(range.endDate)}`} {...panel}>
          {({ balance }) => (
            <>
              <Statement lines={getBalanceLines(balance)} />
              {balance.feesOwed > 0 && (
                <p className="mt-4 text-sm text-gray-600">Students also owe {formatCurrency(balance.feesOwed)} in fees today. Fees count here once they are paid.</p>
              )}
            </>
          )}
        </Panel>
      </div>
    )}
  </ReportPage>
);

export default FinancialStatements;
