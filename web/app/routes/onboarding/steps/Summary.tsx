import type { OnboardingData } from '~/types/onboarding';

type Props = {
  data: OnboardingData;
};

export default function Summary({ data }: Props) {
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Review your choices</h2>

      <ul className="ml-6 list-disc space-y-2">
        <li>
          <strong>Native Language:</strong> {data.nativeLanguage || 'Not selected'}
        </li>
        <li>
          <strong>Interface Language:</strong> {data.interfaceLanguage || 'Not selected'}
        </li>
        <li>
          <strong>Level:</strong> {data.level || 'Not selected'}
        </li>
        <li>
          <strong>Goals:</strong> {data.goals.length > 0 ? data.goals.join(', ') : 'No goals selected'}
        </li>
        <li>
          <strong>Teacher Feedback:</strong> {data.teacherPermission ? 'Allowed' : 'Not allowed'}
        </li>
      </ul>

      <p className="text-base-content/50 mt-6">Click “Finish” to save your onboarding preferences.</p>
    </>
  );
}
