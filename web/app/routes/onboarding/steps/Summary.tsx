import type { OnboardingData } from '~/types/onboarding';

type SummaryProps = {
  data: OnboardingData;
};

export default function Summary({ data }: SummaryProps) {
  return (
    <>
      <h2 className="card-title text-2xl mb-4">Review your choices</h2>

      <ul className="list-disc ml-6 space-y-2">
        <li>
          <strong>Native Language:</strong> {data.nativeLanguage || 'Not selected'}
        </li>
        <li>
          <strong>Interface Language:</strong> {data.interfaceLanguage || 'Not selected'}
        </li>
        <li>
          <strong>Dutch Language Level:</strong> {data.languageLevel || 'Not selected'}
        </li>
        <li>
          <strong>Learning Goals:</strong>{' '}
          {data.learningGoals.length > 0 ? data.learningGoals.join(', ') : 'No goals selected'}
        </li>
        <li>
          <strong>Teacher Feedback:</strong> {data.teacherPermission ? 'Allowed' : 'Not allowed'}
        </li>
      </ul>

      <p className="mt-6 text-base-content/50">Click “Finish” to save your onboarding preferences.</p>
    </>
  );
}
