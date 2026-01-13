import React from 'react';

import type { LessonProgress } from '~/types/profile';

type Props = {
  completedLessons: LessonProgress[];
};

const ProgressTab: React.FC<Props> = ({ completedLessons }) => {
  return (
    <section className="space-y-6">
      <h2 className="mb-2 text-lg font-semibold">Profile progress</h2>

      {/* Completed lessons */}
      <div className="card bg-base-100 ring-base-300 ring-2">
        <div className="card-body py-4">
          <h3 className="mb-2 text-sm font-semibold">Completed lessons</h3>
          {completedLessons.length === 0 ? (
            <p className="text-sm opacity-70">You haven&apos;t completed any lessons yet.</p>
          ) : (
            <div className="max-h-64 space-y-1 overflow-auto">
              {completedLessons.map((lp) => (
                <div
                  key={lp.lesson_id}
                  className="bg-base-100 flex items-center justify-between rounded-md px-3 py-2 text-sm"
                >
                  <span>{lp.lesson_title}</span>
                  <span className="badge badge-success badge-sm">{lp.progress}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Badges */}
      <div className="card bg-base-100 ring-base-300 ring-2">
        <div className="card-body py-4">
          <h3 className="mb-2 text-sm font-semibold">Badges</h3>
          <p className="text-sm opacity-70">
            You don&apos;t have any badges yet. Keep learning to unlock your first badge!
          </p>
        </div>
      </div>
    </section>
  );
};

export default ProgressTab;
