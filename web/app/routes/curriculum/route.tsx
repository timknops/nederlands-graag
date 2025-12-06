import { useRef, useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

interface Lesson {
  id: number;
  title: string;
  description: string;
  language_level: string;
  progress: number;
  completed: boolean;
}

interface Theme {
  id: number;
  title: string;
  description: string;
  progress: number;
  completed: boolean;
  lessons: Lesson[];
}

interface CurriculumResponse {
  items: Theme[];
  count: number;
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <div className="card bg-base-200 w-56 shrink-0 overflow-hidden">
      <figure>
        <img src={`https://picsum.photos/seed/${lesson.id}/224/128`} alt="" className="w-full h-32 object-cover" />
      </figure>
      <div className="h-2 w-full bg-base-300">
        <div className="h-full bg-success" style={{ width: `${lesson.progress}%` }} />
      </div>
      <div className="card-body p-4">
        <h3 className="card-title text-base">{lesson.title}</h3>
        <p className="text-sm opacity-70 line-clamp-2">{lesson.description}</p>
        <div className="card-actions items-center pt-2">
          <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
          {lesson.completed && <span className="badge badge-success badge-sm">Complete</span>}
        </div>
      </div>
    </div>
  );
}

function ThemeRow({ theme }: { theme: Theme }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState);
    return () => el.removeEventListener('scroll', updateScrollState);
  }, [updateScrollState]);

  const smoothScroll = (element: HTMLElement, target: number, duration: number) => {
    const start = element.scrollLeft;
    const change = target - start;
    const startTime = performance.now();
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const animateScroll = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      element.scrollLeft = start + change * easeOutCubic(progress);
      if (progress < 1) {
        requestAnimationFrame(animateScroll);
      }
    };
    requestAnimationFrame(animateScroll);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 720;
    const target = scrollRef.current.scrollLeft + (direction === 'left' ? -scrollAmount : scrollAmount);
    smoothScroll(scrollRef.current, target, 300);
  };

  return (
    <section>
      <h2 className="text-xl font-semibold pb-3">{theme.title}</h2>

      <div className="flex items-stretch gap-2">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="w-10 shrink-0 flex items-center justify-center bg-base-200 hover:bg-base-300 rounded transition-colors cursor-pointer"
            aria-label="Scroll left"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-6">
              <path
                fillRule="evenodd"
                d="M7.72 12.53a.75.75 0 0 1 0-1.06l7.5-7.5a.75.75 0 1 1 1.06 1.06L9.31 12l6.97 6.97a.75.75 0 1 1-1.06 1.06l-7.5-7.5Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}

        {/* Lessons container */}
        <div ref={scrollRef} className="flex gap-4 overflow-hidden">
          {theme.lessons.map((lesson) => (
            <LessonCard key={lesson.id} lesson={lesson} />
          ))}
        </div>

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="w-10 shrink-0 flex items-center justify-center bg-base-200 hover:bg-base-300 rounded transition-colors cursor-pointer"
            aria-label="Scroll right"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-6">
              <path
                fillRule="evenodd"
                d="M16.28 11.47a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 0 1-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 0 1 1.06-1.06l7.5 7.5Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}

export default function Curriculum() {
  const { data, isLoading, error } = useQuery<CurriculumResponse>({
    queryKey: ['curriculum'],
    queryFn: async () => {
      const res = await fetch('http://localhost:8000/api/v1/curriculum/with-progress');
      if (!res.ok) throw new Error('Failed to fetch curriculum');
      return res.json();
    },
  });

  return (
    <main className="flex flex-col gap-8 p-8">
      <section className="flex flex-col items-center justify-start pt-16 px-4">
        <h1 className="text-4xl font-semibold pb-6 text-center">Find your lesson</h1>
        <form className="w-full max-w-lg flex flex-col items-center">
          <label className="input input-lg w-full" htmlFor="lesson-search">
            <span className="sr-only">Search lessons</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-6 h-6 mr-2 opacity-50"
            >
              <path
                fillRule="evenodd"
                d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z"
                clipRule="evenodd"
              />
            </svg>
            <input id="lesson-search" type="search" required placeholder="Search lessons..." />
          </label>
        </form>
      </section>

      {isLoading && (
        <div className="flex justify-center p-8">
          <span className="loading loading-spinner loading-lg" />
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span>Failed to load curriculum</span>
        </div>
      )}

      {data?.items.map((theme) => (
        <ThemeRow key={theme.id} theme={theme} />
      ))}
    </main>
  );
}
