import type { OnboardingData } from '~/types/onboarding';

type Props = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

export default function InterfaceLanguage({ data, setData }: Props) {
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Choose your interface language</h2>

      <select
        className="select select-bordered w-full"
        value={data.interfaceLanguage}
        onChange={(e) => setData({ ...data, interfaceLanguage: e.target.value })}
      >
        <option value="">Select a language</option>
        <option value="en">English</option>
        <option value="nl">Dutch</option>
        <option value="ua">Ukrainian</option>
      </select>
    </>
  );
}
