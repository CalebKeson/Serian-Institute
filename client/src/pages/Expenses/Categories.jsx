// src/pages/Expenses/Categories.jsx
// What expenses are sorted into, and what each may cost in a year.

import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { FolderTree, PiggyBank, Plus, Receipt, Scale, TriangleAlert } from 'lucide-react';
import { ConfirmDelete, Empty, Figures } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import { LoadFailed, PageHeader, RowsOutline } from '../../components/Fees/FeesKit';
import BudgetTable from '../../components/Money/BudgetTable';
import CategoryDialog from '../../components/Money/CategoryDialog';
import { getErrorMessage } from '../../services/courseListAPI';
import { expenseAPI } from '../../services/expenseAPI';
import { CARD, PAGE, PRIMARY, SELECT } from '../../utils/feesStyles';
import { formatMoney } from '../../utils/money';
import { YEARS } from '../../utils/years';
import { useSection } from '../../utils/useSection';

const Categories = () => {
  const navigate = useNavigate();
  const [year, setYear] = useState(YEARS[0]);
  const [open, setOpen] = useState(null); // { category } to edit, {} to add
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const { data, failed, loading, reload } = useSection(useCallback(async () => (await expenseAPI.getCategories(year)).data, [year]));
  const totals = data?.totals;
  const figure = { isReady: Boolean(totals), failed };

  const handleDelete = async () => {
    setIsBusy(true);
    try {
      await expenseAPI.removeCategory(deleting._id);
      toast.success('Category deleted');
      setDeleting(null);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Categories and budgets" note="What expenses are sorted into, and what each may cost" onBack={() => navigate('/expenses')}>
        <select aria-label="Year" value={year} onChange={event => setYear(event.target.value)} className={SELECT}>
          {YEARS.map(option => <option key={option} value={option}>{option}</option>)}
        </select>
        <button type="button" onClick={() => setOpen({})} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add category</button>
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={PiggyBank} label="Budget" value={formatMoney(totals?.budget)} note={`For ${year}`} {...figure} />
        <Figure icon={Receipt} color="bg-orange-50 text-orange-700" label="Spent" value={formatMoney(totals?.spent)} note="Approved or paid" {...figure} />
        <Figure icon={Scale} color="bg-emerald-50 text-emerald-700" label="Left" value={formatMoney(totals?.left)} note="Budget less spending" {...figure} />
        <Figure icon={TriangleAlert} color="bg-gray-100 text-gray-600" label="Without a budget" value={formatMoney(totals?.unplanned)} note="Spent where none is set" {...figure} />
      </Figures>

      {failed ? <LoadFailed onRetry={reload}>The categories could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden ${loading && data ? 'opacity-60' : ''}`} aria-label="Categories" aria-busy={loading}>
          {!data ? <div className="py-4"><RowsOutline /></div> : data.data.length ? (
            <BudgetTable rows={data.data} totals={totals} onEdit={category => setOpen({ category })} onDelete={setDeleting} />
          ) : <Empty icon={FolderTree} title="No categories yet">Add some, such as Rent or Electricity, before recording expenses.</Empty>}
        </section>
      )}

      {open && <CategoryDialog category={open.category} categories={data?.data || []} onClose={() => setOpen(null)} onSaved={reload} />}
      {deleting && (
        <ConfirmDelete title="Delete category" isBusy={isBusy} onCancel={() => setDeleting(null)} onConfirm={handleDelete}>
          <p>Delete <strong>{deleting.name}</strong>? This cannot be undone.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Categories;
