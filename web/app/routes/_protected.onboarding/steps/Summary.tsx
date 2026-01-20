import type { OnboardingData } from '~/types/onboarding';

type SummaryProps = {
  data: OnboardingData;
};

export default function Summary({ data }: SummaryProps) {
  const teacherEmails = data.teacherEmails ?? [];

  return (
    <>
      <h2 className="card-title mb-4 text-2xl">Review your choices</h2>

      <ul className="ml-6 list-disc space-y-2">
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
          <strong>Teacher Feedback:</strong> {teacherEmails.length > 0 ? 'Allowed' : 'Not allowed'}
        </li>
        {teacherEmails.length > 0 && (
          <li>
            <strong>Teacher Emails:</strong> {teacherEmails.join(', ')}
          </li>
        )}
      </ul>

      <p className="text-base-content/50 mt-6">Click “Finish” to save your onboarding preferences.</p>
    </>
  );
}
