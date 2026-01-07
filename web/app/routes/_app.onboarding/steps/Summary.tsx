import type { OnboardingData } from '~/types/onboarding';

type SummaryProps = {
  data: OnboardingData;
};

export default function Summary({ data }: SummaryProps) {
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
          <strong>Teacher Feedback:</strong> {data.teacherPermission ? 'Allowed' : 'Not allowed'}
        </li>
        {/* Show teacher emails */}
        {data.teacherPermission && (
          <li>
            <strong>Teacher Emails:</strong>{' '}
            {data.teacherEmails && data.teacherEmails.length > 0 ? data.teacherEmails.join(', ') : 'No teachers added'}
          </li>
        )}
      </ul>

      <p className="text-base-content/50 mt-6">Click “Finish” to save your onboarding preferences.</p>
    </>
  );
}
