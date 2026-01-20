import React from 'react';

import type { ProfileTab, UserProfile } from '~/types/profile';
import { ChevronRightIcon } from './Icons';
import { useTheme } from '~/hooks/useTheme';

type Props = {
  profile: UserProfile;
  initials: string;
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  notificationsMuted: boolean;
  onToggleNotifications: (muted: boolean) => void;
};

const ProfileSidebar: React.FC<Props> = ({
  profile,
  initials,
  activeTab,
  onTabChange,
  notificationsMuted,
  onToggleNotifications,
}) => {
  const { isLight, setTheme } = useTheme();

  return (
    <aside className="card bg-base-200 ring-base-300 ring-2">
      <div className="card-body">
        {/* avatar + name */}
        <div className="mb-4 flex items-center gap-4">
          <div className="avatar">
            <div className="ring-primary ring-offset-base-100 flex w-20 items-center justify-center rounded-full text-xl font-bold ring ring-offset-2">
              {initials}
            </div>
          </div>
          <div className="text-sm">
            <div className="text-base font-semibold">{profile.username}</div>
            <div className="text-xs opacity-70">{profile.email}</div>
          </div>
        </div>

        <div className="border-base-300 my-4 border-t" />

        {/* nav buttons */}
        <div className="flex flex-col gap-2 text-sm">
          <button
            type="button"
            className={`btn btn-sm justify-between ${activeTab === 'profile' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onTabChange('profile')}
          >
            <span>My profile</span>
            <ChevronRightIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            className={`btn btn-sm justify-between ${activeTab === 'progress' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onTabChange('progress')}
          >
            <span>Profile progress</span>
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>

        {/* theme row */}
        <div className="mt-4 flex items-center justify-between text-sm">
          <span>Theme</span>
          <label className="label cursor-pointer gap-2">
            <span className="label-text text-xs opacity-70">{isLight ? 'Light' : 'Dark'}</span>
            <input
              type="checkbox"
              className="toggle toggle-sm"
              checked={!isLight}
              onChange={(e) => setTheme(e.target.checked ? 'dark' : 'light')}
            />
          </label>
        </div>

        {/* notification row */}
        <div className="mt-6 flex items-center justify-between text-sm">
          <span>Notification</span>
          <label className="label cursor-pointer gap-2">
            <span className="label-text text-xs opacity-70">{notificationsMuted ? 'Active' : 'Muted'}</span>
            <input
              type="checkbox"
              className="toggle toggle-sm"
              checked={notificationsMuted}
              onChange={(e) => onToggleNotifications(e.target.checked)}
            />
          </label>
        </div>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
