import type { OnboardingData } from '~/types/onboarding';

type Props = {
  data: OnboardingData;
  setData: (data: OnboardingData) => void;
};

// Props is the information you give to a component.
export default function NativeLanguage({ data, setData }: Props) {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">What is your native language?</h2>

      <select
        className="select select-bordered w-full"
        value={data.nativeLanguage}
        onChange={(e) => setData({ ...data, nativeLanguage: e.target.value })}
      >
        <option value="">Select your native language</option>
        <option value="en">English</option>
        <option value="nl">Dutch</option>
        <option value="ua">Ukrainian</option>
      </select>
    </div>
  );
}
