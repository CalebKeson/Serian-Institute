// src/pages/Users/Users.jsx
// Everyone who has a login, and what each may do.

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Edit, Eye, Plus, Trash2, UserCheck, UserPlus, UserX, Users as UsersIcon } from 'lucide-react';
import { Badge, ConfirmDelete, Empty, Figures, ServerPager, Tabs } from '../../components/Common/PageKit';
import Figure from '../../components/Dashboard/Figure';
import { LoadFailed, PageHeader, Person, RowsOutline, SearchBox, SortHeading } from '../../components/Fees/FeesKit';
import { Filter } from '../../components/Money/MoneyKit';
import UserDetails from '../../components/Users/UserDetails';
import UserForm from '../../components/Users/UserForm';
import { getErrorMessage } from '../../services/courseListAPI';
import { userAPI } from '../../services/userAPI';
import { useAuthStore } from '../../stores/authStore';
import { CARD, ICON_BUTTON, PAGE, PRIMARY, TABLE, TD, TH } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { getActive } from '../../utils/money';
import { useSection } from '../../utils/useSection';
import { useServerList } from '../../utils/useServerList';
import { getRoleBadge, ROLES } from '../../utils/users';

const ACTIVE = [['true', 'Active'], ['false', 'Inactive']];
const PROFILE_NOTES = { student: 'Their student record goes too.', instructor: 'Their instructor profile and salary records go too.' };
const loadStats = async () => (await userAPI.getStats()).data.data;

const Row = ({ user, isMe, onOpen }) => (
  <tr className="hover:bg-gray-50">
    <td className={`${TD} pl-5 min-w-56`}>
      <button type="button" onClick={() => onOpen('details', user)} className="max-w-full text-left hover:underline">
        <Person name={user.name} note={user.email || 'No email'} badge={isMe && <span className="font-normal text-gray-500"> (you)</span>} />
      </button>
    </td>
    <td className={TD}>
      <Badge {...getRoleBadge(user.role)} />
      {user.studentInfo && <span className="mt-1 block text-xs text-gray-500">{user.studentInfo.admissionNumber}</span>}
    </td>
    <td className={TD}><Badge {...getActive(user.isActive)} /></td>
    <td className={`${TD} whitespace-nowrap`}>{formatDay(user.createdAt)}</td>
    <td className={`${TD} text-right whitespace-nowrap`}>
      <button type="button" onClick={() => onOpen('details', user)} aria-label={`Open ${user.name}`} title="Open" className={ICON_BUTTON}><Eye className="w-4 h-4" /></button>
      <button type="button" onClick={() => onOpen('edit', user)} aria-label={`Change ${user.name}`} title="Change" className={ICON_BUTTON}><Edit className="w-4 h-4" /></button>
      <button
        type="button" onClick={() => onOpen('delete', user)} disabled={isMe} aria-label={`Delete ${user.name}`}
        title={isMe ? 'You cannot delete your own account' : 'Delete'} className={ICON_BUTTON}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </td>
  </tr>
);

const Users = () => {
  const myId = useAuthStore(state => state.user?._id);
  const [typed, setTyped] = useState('');
  const [role, setRole] = useState('');
  const [isActive, setIsActive] = useState('');
  const [sort, setSort] = useState({ key: 'createdAt', isDown: true });
  const [open, setOpen] = useState(null); // { kind, user }
  const [isBusy, setIsBusy] = useState(false);

  const stats = useSection(loadStats);
  const { rows, pagination, isReady, failed, loading, reload, search, onPage } =
    useServerList(userAPI.getUsers, typed, { role, isActive, sortBy: sort.key, sortOrder: sort.isDown ? 'desc' : 'asc' });
  const totals = stats.data;
  const figure = { isReady: Boolean(totals), failed: stats.failed };
  const countOf = (key) => (totals ? ` (${totals.byRole[key] || 0})` : '');

  const close = () => setOpen(null);
  const finish = () => { close(); reload(); stats.reload(); };
  const show = (kind, user) => setOpen({ kind, user });

  const remove = async () => {
    setIsBusy(true);
    try {
      await userAPI.remove(open.user._id);
      toast.success('User deleted');
      finish();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
  };

  return (
    <div className={PAGE}>
      <PageHeader title="Users" note="Everyone with a login, and what each may do">
        <button type="button" onClick={() => show('add')} className={PRIMARY}><Plus className="w-4 h-4 mr-2" />Add user</button>
      </PageHeader>

      <Figures count={4}>
        <Figure isMain icon={UsersIcon} label="All users" value={totals?.totalUsers.toLocaleString()} note="Of every role" {...figure} />
        <Figure icon={UserCheck} color="bg-emerald-50 text-emerald-700" label="Active" value={totals?.activeUsers.toLocaleString()} note="Not switched off" {...figure} />
        <Figure icon={UserX} color="bg-orange-50 text-orange-700" label="Switched off" value={totals?.inactiveUsers.toLocaleString()} note="Cannot sign in" {...figure} />
        <Figure icon={UserPlus} color="bg-violet-50 text-violet-700" label="New" value={totals?.newThisMonth.toLocaleString()} note="Added this month" {...figure} />
      </Figures>

      <Tabs
        label="Roles" active={role} onChange={setRole}
        tabs={[['', 'Everyone'], ...ROLES.map(([key, label]) => [key, `${label}s${countOf(key)}`])]}
      />

      {failed ? <LoadFailed onRetry={reload}>The users could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Users" aria-busy={loading}>
          <div className="p-5 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
            <SearchBox value={typed} onChange={setTyped} placeholder="Search name or email" className="w-full sm:w-80" />
            <Filter label="Active or not" value={isActive} onChange={setIsActive} options={ACTIVE} />
          </div>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <div className="relative overflow-x-auto">
                <table className={TABLE}>
                  <thead className="border-y border-gray-100 bg-gray-50">
                    <tr>
                      <SortHeading label="Name" field="name" sort={sort} onSort={setSort} className="pl-5" />
                      <th scope="col" className={TH}>Role</th>
                      <th scope="col" className={TH}>Status</th>
                      <SortHeading label="Added" field="createdAt" sort={sort} onSort={setSort} />
                      <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {rows.map(user => <Row key={user._id} user={user} isMe={user._id === myId} onOpen={show} />)}
                  </tbody>
                </table>
              </div>
              <ServerPager pagination={pagination} onPage={onPage} noun="users" />
            </div>
          ) : (
            <Empty icon={UsersIcon} title="No users match">{search ? 'Try another name or email.' : 'Try another role or status.'}</Empty>
          )}
        </section>
      )}

      {open?.kind === 'add' && <UserForm onClose={close} onSaved={finish} />}
      {open?.kind === 'edit' && <UserForm user={open.user} isMe={open.user._id === myId} onClose={close} onSaved={finish} />}
      {open?.kind === 'details' && <UserDetails user={open.user} onClose={close} onEdit={() => show('edit', open.user)} />}
      {open?.kind === 'delete' && (
        <ConfirmDelete title="Delete user" isBusy={isBusy} onCancel={close} onConfirm={remove}>
          <p>Delete the login of <strong>{open.user.name}</strong>? {PROFILE_NOTES[open.user.role]} This cannot be undone.</p>
          <p>To only stop them from signing in, switch the account off instead.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Users;
