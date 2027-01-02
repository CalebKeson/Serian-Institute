// src/pages/Settings/Settings.jsx

import React from 'react';
import { Link } from 'react-router';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Card, Facts } from '../../components/Common/PageKit';
import { PageHeader } from '../../components/Fees/FeesKit';
import { useAuthStore } from '../../stores/authStore';
import { PAGE, SECONDARY } from '../../utils/feesStyles';
import { useThemeStore } from '../../utils/theme';
import { getRole } from '../../utils/users';

const THEMES = [
  ['light', 'Light', 'Dark words on white', Sun],
  ['dark', 'Dark', 'Easier on the eyes at night', Moon],
  ['auto', 'Same as this device', 'Changes when your device does', Monitor]
];

const Theme = ({ name, label, note, icon, isChosen, onChoose }) => {
  const Icon = icon;
  return (
    <label
      className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-blue-500 ${
        isChosen ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
    >
      <input type="radio" name="theme" value={name} checked={isChosen} onChange={onChoose} className="sr-only" />
      <Icon className={`w-5 h-5 flex-shrink-0 ${isChosen ? 'text-blue-700' : 'text-gray-500'}`} />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-gray-900">{label}</span>
        <span className="block text-sm text-gray-600">{note}</span>
      </span>
    </label>
  );
};

const Settings = () => {
  const user = useAuthStore(state => state.user);
  const { theme, setTheme } = useThemeStore();
  return (
    <div className={PAGE}>
      <PageHeader title="Settings" note="How the system looks for you" />
      <Card title="Appearance" note="Kept on this device, so each of your devices can be different">
        <fieldset className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          <legend className="sr-only">Appearance</legend>
          {THEMES.map(([name, label, note, icon]) => (
            <Theme key={name} name={name} label={label} note={note} icon={icon} isChosen={theme === name} onChoose={() => setTheme(name)} />
          ))}
        </fieldset>
      </Card>
      <Card
        title="My account" note="Your name, email, picture and password are on your profile"
        action={<Link to="/profile" className={SECONDARY}>Open my profile</Link>}
      >
        <Facts columns="sm:grid-cols-3" items={[['Name', user?.name], ['Email', user?.email], ['Role', getRole(user?.role).label]]} />
      </Card>
    </div>
  );
};

export default Settings;
