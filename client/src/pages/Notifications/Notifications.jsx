// src/pages/Notifications/Notifications.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, MailOpen, Trash2 } from 'lucide-react';
import { ConfirmDelete, Empty, ServerPager, Tabs } from '../../components/Common/PageKit';
import { LoadFailed, PageHeader, RefreshButton, RowsOutline } from '../../components/Fees/FeesKit';
import { Filter } from '../../components/Money/MoneyKit';
import { getErrorMessage } from '../../services/courseListAPI';
import { notificationAPI } from '../../services/notificationAPI';
import { useNotificationStore } from '../../stores/notificationStore';
import { CARD, ICON_BUTTON, PAGE, SECONDARY } from '../../utils/feesStyles';
import { nameAgo, nameMoment } from '../../utils/moments';
import { getKind, KINDS } from '../../utils/notifications';
import { useServerList } from '../../utils/useServerList';

const Item = ({ notification, isChecked, onCheck, onOpen, onRead, onRemove }) => {
  const { title, message, type, status, createdAt } = notification;
  const { icon: Icon, color } = getKind(type);
  const isUnread = status === 'unread';
  return (
    <li className={`flex items-start gap-3 px-4 sm:px-5 py-4 ${isUnread ? 'bg-blue-50' : 'hover:bg-gray-50'}`}>
      <input type="checkbox" checked={isChecked} onChange={onCheck} aria-label={`Choose ${title}`} className="mt-2.5 h-4 w-4 flex-shrink-0" />
      <span className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}><Icon className="w-5 h-5" /></span>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left group">
        <span className={`block text-sm text-gray-900 break-words group-hover:underline ${isUnread ? 'font-semibold' : 'font-medium'}`}>
          {title}{isUnread && <span className="sr-only"> (unread)</span>}
        </span>
        <span className="mt-0.5 block text-sm text-gray-700 break-words">{message}</span>
        <time dateTime={createdAt} title={nameMoment(createdAt)} className="mt-1 block text-xs text-gray-600">{nameAgo(createdAt)}</time>
      </button>
      <span className="flex flex-col sm:flex-row flex-shrink-0 -mr-2">
        {isUnread && (
          <button type="button" onClick={onRead} aria-label={`Mark ${title} as read`} title="Mark as read" className={ICON_BUTTON}><MailOpen className="w-4 h-4" /></button>
        )}
        <button type="button" onClick={onRemove} aria-label={`Delete ${title}`} title="Delete" className={ICON_BUTTON}><Trash2 className="w-4 h-4" /></button>
      </span>
    </li>
  );
};

const Notifications = () => {
  const navigate = useNavigate();
  const unread = useNotificationStore(state => state.unreadCount);
  const fetchUnread = useNotificationStore(state => state.fetchUnreadCount);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [checked, setChecked] = useState([]);
  const [isClearing, setIsClearing] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const { rows, pagination, isReady, failed, loading, reload, onPage } = useServerList(notificationAPI.getNotifications, '', { status, type, limit: '10' });
  // Only what is on screen can be chosen
  const chosen = rows.filter(row => checked.includes(row._id));

  const refresh = () => { setChecked([]); reload(); fetchUnread(); };
  const act = async (change, done) => {
    setIsBusy(true);
    try {
      await change();
      if (done) toast.success(done);
      setIsClearing(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
    setIsBusy(false);
    refresh();
  };
  const toggle = (id) => setChecked(previous => (previous.includes(id) ? previous.filter(other => other !== id) : [...previous, id]));

  const open = async ({ _id, status: state, actionUrl }) => {
    if (state !== 'unread') return actionUrl && navigate(actionUrl);
    if (!actionUrl) return act(() => notificationAPI.markAsRead(_id));
    navigate(actionUrl);
    await notificationAPI.markAsRead(_id).catch(() => {}); // it stays unread, which does no harm
    fetchUnread();
  };
  const filter = (set) => (value) => { set(value); setChecked([]); };

  return (
    <div className={PAGE}>
      <PageHeader title="Notifications" note={unread ? `${unread} unread. Each is kept for 30 days.` : 'You have read them all. Each is kept for 30 days.'}>
        <RefreshButton onClick={refresh} isLoading={loading} />
        <button type="button" onClick={() => act(notificationAPI.markAllAsRead, 'All marked as read')} disabled={isBusy || !unread} className={SECONDARY}>
          <CheckCheck className="w-4 h-4 mr-2" />Mark all as read
        </button>
        <button type="button" onClick={() => setIsClearing(true)} disabled={!pagination.results} className={SECONDARY}><Trash2 className="w-4 h-4 mr-2" />Delete all</button>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Read or not" active={status} onChange={filter(setStatus)} tabs={[['', 'All'], ['unread', 'Unread'], ['read', 'Read']]} />
        <Filter label="Everything" value={type} onChange={filter(setType)} options={KINDS} />
      </div>

      {failed ? <LoadFailed onRetry={reload}>The notifications could not be loaded.</LoadFailed> : (
        <section className={`${CARD} overflow-hidden`} aria-label="Notifications" aria-busy={loading}>
          {!isReady ? <RowsOutline /> : rows.length ? (
            <div className={loading ? 'opacity-60' : ''}>
              <div className="min-h-16 px-4 sm:px-5 py-3 flex flex-wrap items-center gap-2 border-b border-gray-200">
                <label className="mr-auto flex items-center gap-3 text-sm text-gray-700">
                  <input
                    type="checkbox" checked={chosen.length === rows.length} className="h-4 w-4"
                    onChange={() => setChecked(chosen.length === rows.length ? [] : rows.map(row => row._id))}
                  />
                  {chosen.length ? `${chosen.length} chosen` : 'Choose all on this page'}
                </label>
                {chosen.length > 0 && (
                  <>
                    <button
                      type="button" disabled={isBusy} className={SECONDARY}
                      onClick={() => act(() => Promise.all(chosen.map(({ _id }) => notificationAPI.markAsRead(_id))), 'Marked as read')}
                    >
                      Mark as read
                    </button>
                    <button
                      type="button" disabled={isBusy} className={SECONDARY}
                      onClick={() => act(() => Promise.all(chosen.map(({ _id }) => notificationAPI.remove(_id))), `${chosen.length} deleted`)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
              <ul className="divide-y divide-gray-100">
                {rows.map(row => (
                  <Item
                    key={row._id} notification={row} isChecked={checked.includes(row._id)} onCheck={() => toggle(row._id)} onOpen={() => open(row)}
                    onRead={() => act(() => notificationAPI.markAsRead(row._id))} onRemove={() => act(() => notificationAPI.remove(row._id), 'Deleted')}
                  />
                ))}
              </ul>
              <ServerPager pagination={pagination} onPage={onPage} noun="notifications" />
            </div>
          ) : (
            <Empty icon={Bell} title={status === 'unread' ? 'Nothing unread' : 'No notifications'}>
              {type ? 'There are none of this kind.' : 'You will be told here when something happens.'}
            </Empty>
          )}
        </section>
      )}

      {isClearing && (
        <ConfirmDelete title="Delete all notifications" isBusy={isBusy} onCancel={() => setIsClearing(false)} onConfirm={() => act(notificationAPI.removeAll, 'All deleted')}>
          <p>Delete every notification you have, read and unread? This cannot be undone. Nobody else&apos;s are touched.</p>
        </ConfirmDelete>
      )}
    </div>
  );
};

export default Notifications;
