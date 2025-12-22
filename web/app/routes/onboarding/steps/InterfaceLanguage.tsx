import type { LanguageCode, OnboardingData } from '~/types/onboarding';

type InterfaceLanguageProps = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function InterfaceLanguage({ data, setData }: InterfaceLanguageProps) {
  return (
    <>
      <h2 className="card-title text-2xl mb-4">Choose your interface language</h2>

      <select
        className="select select-bordered w-full"
        value={data.interfaceLanguage}
        onChange={(e) => setData({ ...data, interfaceLanguage: e.target.value as LanguageCode })}
      >
        <option value="">Select a language</option>
        <option value="en">English</option>
        <option value="nl">Dutch</option>
        <option value="ua">Ukrainian</option>
      </select>
    </>
  );
}
