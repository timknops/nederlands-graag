import type { OnboardingData } from '~/types/onboarding';

type TeacherPermissionProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function TeacherPermission({ data, setData }: TeacherPermissionProps) {
  return (
    <>
      <h2 className="card-title text-2xl mb-4">Teacher Feedback</h2>

      <p className="mb-4">Would you like to allow a teacher to view your exercises and give feedback?</p>

      <label className="label cursor-pointer">
        <span className="label-text">Allow teacher feedback</span>
        <input
          type="checkbox"
          className="toggle toggle-primary"
          checked={data.teacherPermission}
          onChange={(e) => setData({ ...data, teacherPermission: e.target.checked })}
        />
      </label>
    </>
  );
}
