import type { LanguageCode, OnboardingData } from '~/types/onboarding';

type NativeLanguageProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function NativeLanguage({ data, setData }: NativeLanguageProps) {
  return (
    <>
      <h2 className="card-title text-2xl mb-4">What is your native language?</h2>

      <select
        className="select select-bordered w-full"
        value={data.nativeLanguage}
        onChange={(e) => setData({ ...data, nativeLanguage: e.target.value as LanguageCode })}
      >
        <option value="">Select your native language</option>
        <option value="en">English</option>
        <option value="nl">Dutch</option>
        <option value="ua">Ukrainian</option>
      </select>
    </>
  );
}
