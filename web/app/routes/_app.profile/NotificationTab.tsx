import React from 'react';

export type NotificationHistoryItem = {
  id: number;
  subject: string;
  sent_at: string;
};

type Props = {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  history: NotificationHistoryItem[];
  isSaving?: boolean;
};

const NotificationTab: React.FC<Props> = ({ enabled, onToggle, history, isSaving = false }) => {
  return (
    <section className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-lg font-semibold">Notifications</h2>

        {/* Daily reminders toggle row*/}
        <div className="mt-3 flex items-center justify-between">
          <div className="text-sm">
            <div className="font-medium">Daily reminders</div>
            <div className="text-xs opacity-70">{enabled ? 'Enabled' : 'Disabled'}</div>
          </div>

          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={enabled}
            disabled={isSaving}
            onChange={(e) => onToggle(e.target.checked)}
          />
        </div>
      </div>

      {/* History */}
      <div className="card bg-base-100 ring-base-300 ring-2">
        <div className="card-body py-4">
          <h3 className="mb-2 text-sm font-semibold">Notification history</h3>

          {history.length === 0 ? (
            <p className="text-sm opacity-70">No notifications sent yet.</p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div key={item.id} className="bg-base-200 flex items-center justify-between rounded-md px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{item.subject}</div>
                    <div className="text-xs opacity-70">{new Date(item.sent_at).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default NotificationTab;
