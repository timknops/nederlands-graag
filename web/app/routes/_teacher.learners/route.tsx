import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { teachingApi } from '~/api/teaching';
import ErrorState from '~/components/ErrorState';

export default function TeacherLearners() {
  const navigate = useNavigate();
  const {
    data: learners,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['teaching', 'learners'],
    queryFn: teachingApi.getLearners,
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8">
        <section>
          <h1 className="mb-2 text-3xl font-bold">My Learners</h1>
          <p className="text-base-content/70 max-w-2xl">
            View your learners&apos; completed lessons and provide feedback.
          </p>
        </section>
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-8">
        <section>
          <h1 className="mb-2 text-3xl font-bold">My Learners</h1>
          <p className="text-base-content/70 max-w-2xl">
            View your learners&apos; completed lessons and provide feedback.
          </p>
        </section>
        <ErrorState message={error.message} onRetry={refetch} />
      </div>
    );
  }

  if (!learners || learners.length === 0) {
    return (
      <div className="flex flex-col gap-8">
        <section>
          <h1 className="mb-2 text-3xl font-bold">My Learners</h1>
          <p className="text-base-content/70 max-w-2xl">
            View your learners&apos; completed lessons and provide feedback.
          </p>
        </section>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="bg-base-200 mb-4 flex h-16 w-16 items-center justify-center rounded-full">
            <svg
              className="text-base-content/40 h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium">No learners yet</h3>
          <p className="text-base-content/60 mt-1 text-center">
            You don&apos;t have any learners who have granted you permission to view their progress.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="mb-2 text-3xl font-bold">My Learners</h1>
        <p className="text-base-content/70 max-w-2xl">
          View your learners&apos; completed lessons and provide feedback.
        </p>
      </section>

      <section className="w-full">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="divide-base-300 divide-y">
              {learners.map((learner) => {
                const hasName = learner.first_name || learner.last_name;
                const displayName = hasName ? `${learner.first_name} ${learner.last_name}`.trim() : null;

                return (
                  <tr
                    key={learner.id}
                    className="hover:bg-base-200 cursor-pointer transition-colors"
                    onClick={() => navigate(`/learners/${learner.id}`)}
                  >
                    <td>
                      {displayName ? (
                        <div className="font-medium">{displayName}</div>
                      ) : (
                        <div className="text-base-content/50 italic">No name provided</div>
                      )}
                    </td>
                    <td>{learner.username}</td>
                    <td>
                      <span className="text-base-content/60">{learner.email}</span>
                    </td>
                    <td>
                      <span className="badge badge-outline">{learner.language_level}</span>
                    </td>
                    <td>
                      <span
                        className={`badge ${learner.permission_status === 'granted' ? 'badge-success' : 'badge-warning'}`}
                      >
                        {learner.permission_status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
