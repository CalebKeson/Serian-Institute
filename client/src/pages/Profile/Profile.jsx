// src/pages/Profile/Profile.jsx
// The account of the person signed in.

import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { Camera, LogOut, Settings } from 'lucide-react';
import { Badge } from '../../components/Common/PageKit';
import { LoadFailed, PageHeader, PageOutline } from '../../components/Fees/FeesKit';
import ChangePassword from '../../components/Profile/ChangePassword';
import ProfileDetails from '../../components/Profile/ProfileDetails';
import RoleCard from '../../components/Profile/RoleCard';
import { getErrorMessage } from '../../services/courseListAPI';
import { userAPI } from '../../services/userAPI';
import { useAuthStore } from '../../stores/authStore';
import { CARD, PAGE, SECONDARY } from '../../utils/feesStyles';
import { formatDay } from '../../utils/formatDay';
import { makeSmall } from '../../utils/picture';
import { useSection } from '../../utils/useSection';
import { getRoleBadge } from '../../utils/users';

const load = async () => (await userAPI.getProfile()).data.data;

const Picture = ({ user, onSaved }) => {
  const input = useRef(null);
  const [isBusy, setIsBusy] = useState(false);

  const save = async (getPicture, done) => {
    setIsBusy(true);
    try {
      const avatarUrl = await getPicture();
      const { data } = await userAPI.updateProfile({ avatarUrl });
      toast.success(done);
      onSaved(data.data);
    } catch (error) {
      toast.error(error.isAxiosError ? getErrorMessage(error) : 'This picture could not be opened. Try another one.');
    }
    setIsBusy(false);
  };
  const choose = ({ target }) => {
    const [file] = target.files;
    target.value = ''; // so that the same file can be chosen again
    if (file) save(() => makeSmall(file), 'Picture saved');
  };

  return (
    <div className="flex items-center gap-4">
      {user.avatarUrl
        ? <img src={user.avatarUrl} alt="" className="h-20 w-20 rounded-full object-cover flex-shrink-0" />
        : (
          <span aria-hidden="true" className="h-20 w-20 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 text-3xl font-bold text-white">
            {user.name?.charAt(0).toUpperCase()}
          </span>
        )}
      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="image/*" onChange={choose} aria-label="Choose a picture" tabIndex={-1} className="sr-only" />
        <button type="button" onClick={() => input.current.click()} disabled={isBusy} className={SECONDARY}>
          <Camera className="w-4 h-4 mr-2" />{isBusy ? 'Saving…' : user.avatarUrl ? 'Change picture' : 'Add a picture'}
        </button>
        {user.avatarUrl && <button type="button" onClick={() => save(async () => '', 'Picture removed')} disabled={isBusy} className={SECONDARY}>Remove</button>}
      </div>
    </div>
  );
};

const Profile = () => {
  const navigate = useNavigate();
  const logout = useAuthStore(state => state.logout);
  const { data, failed, reload } = useSection(load);

  // The menu shows the name too
  const handleSaved = ({ _id, name, email, role }) => {
    const user = { _id, name, email, role };
    localStorage.setItem('userData', JSON.stringify(user));
    useAuthStore.setState({ user });
    reload();
  };

  const user = data?.user;
  return (
    <div className={PAGE}>
      <PageHeader title="My profile" note="Your details, and how you sign in">
        <Link to="/settings" className={SECONDARY}><Settings className="w-4 h-4 mr-2" />Settings</Link>
        <button type="button" onClick={() => { logout(); navigate('/login'); }} className={SECONDARY}><LogOut className="w-4 h-4 mr-2" />Sign out</button>
      </PageHeader>

      {failed ? <LoadFailed onRetry={reload}>Your profile could not be loaded.</LoadFailed> : !user ? <PageOutline label="your profile" figures={3} /> : (
        <>
          <section aria-label="You" className={`${CARD} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5`}>
            <div className="min-w-0 sm:order-2 sm:flex-1">
              <p className="text-xl font-semibold text-gray-900 break-words">{user.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-gray-600">
                <Badge {...getRoleBadge(user.role)} />
                <span>Since {formatDay(user.createdAt)}</span>
              </div>
            </div>
            <Picture user={user} onSaved={handleSaved} />
          </section>

          <div className={`grid gap-5 items-start ${data.roleData ? 'lg:grid-cols-3' : ''}`}>
            <div className="space-y-5 min-w-0 lg:col-span-2">
              <ProfileDetails user={user} onSaved={handleSaved} />
              <ChangePassword />
            </div>
            {data.roleData && <RoleCard role={user.role} data={data.roleData} />}
          </div>
        </>
      )}
    </div>
  );
};

export default Profile;
