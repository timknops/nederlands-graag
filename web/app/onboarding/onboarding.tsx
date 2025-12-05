import { useEffect, useState } from 'react';

export default function Onboarding() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/onboarding')
      .then((response) => response.json())
      .then((data) => setMessage(data.message));
  }, []);

  return (
    <main className="flex flex-col gap-8 items-center justify-center min-h-screen">
      <header className="flex flex-col items-center gap-9">
        <h1 className="text-4xl font-bold">Welcome to the Onboarding Page</h1>
      </header>
      <button className="btn btn-primary">{message}</button>
      <div className="max-w-[300px] w-full space-y-6 px-4">
        <nav className="rounded-3xl border border-gray-200 p-6 dark:border-gray-700 space-y-4">
          <p className="leading-6 text-gray-700 dark:text-gray-200 text-center">
            Let get started with your onboarding!
          </p>
        </nav>
      </div>
    </main>
  );
}
