import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { teachingApi } from '~/api/teaching';
import ErrorState from '~/components/ErrorState';

export default function TeacherLearners() {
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
      <main className="flex flex-col">
        <section className="flex flex-col items-center justify-start px-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">My Learners</h1>
        </section>
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex flex-col">
        <section className="flex flex-col items-center justify-start px-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">My Learners</h1>
        </section>
        <ErrorState message={error.message} onRetry={refetch} />
      </main>
    );
  }

  if (!learners || learners.length === 0) {
    return (
      <main className="flex flex-col">
        <section className="flex flex-col items-center justify-start px-4 pb-8">
          <h1 className="pb-6 text-center text-4xl font-semibold">My Learners</h1>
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
          <p className="text-base-content/60 mt-1">
            You don't have any learners who have granted you permission to view their progress.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col">
      <section className="flex flex-col items-center justify-start px-4 pb-8">
        <h1 className="pb-2 text-center text-4xl font-semibold">My Learners</h1>
        <p className="text-base-content/60">View your learners' completed lessons and provide feedback.</p>
      </section>

      <section className="w-full">
        <div className="overflow-x-auto">
          <table className="table-zebra table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Level</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {learners.map((learner) => (
                <tr key={learner.id} className="hover">
                  <td>
                    <div className="font-medium">
                      {learner.first_name} {learner.last_name}
                    </div>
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
                  <td>
                    <Link to={`/teacher/learners/${learner.id}`} className="btn btn-ghost btn-sm">
                      View Progress
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="size-4"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                      </svg>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
