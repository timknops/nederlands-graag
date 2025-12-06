import { useRef, useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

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
        <p className="text-sm text-base-content/60 line-clamp-2">{lesson.description}</p>
        <div className="card-actions items-center pt-2">
          <span className="badge badge-outline badge-sm">{lesson.language_level}</span>
          {lesson.completed && <span className="badge badge-success badge-sm">Complete</span>}
        </div>
      </div>
    </div>
  );
}

function ThemeRow({ theme }: { theme: Theme }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const [maxOffset, setMaxOffset] = useState(0);

  useEffect(() => {
    const updateMaxOffset = () => {
      if (!containerRef.current || !trackRef.current) return;
      const containerWidth = containerRef.current.clientWidth;
      const trackWidth = trackRef.current.scrollWidth;
      setMaxOffset(Math.max(0, trackWidth - containerWidth));
    };
    updateMaxOffset();
    window.addEventListener('resize', updateMaxOffset);
    return () => window.removeEventListener('resize', updateMaxOffset);
  }, [theme.lessons]);

  const scroll = (direction: 'left' | 'right') => {
    const firstCard = trackRef.current?.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard?.offsetWidth ?? 224;
    const gap = 16; // gap-4
    const cardStep = cardWidth + gap;

    // Scroll by container width, but snap to card boundaries
    const containerWidth = containerRef.current?.clientWidth ?? 800;
    const cardsToScroll = Math.floor(containerWidth / cardStep);
    const scrollAmount = cardsToScroll * cardStep;

    setOffset((prev) => {
      const next = direction === 'left' ? prev - scrollAmount : prev + scrollAmount;
      return Math.max(0, Math.min(next, maxOffset));
    });
  };

  const canScrollLeft = offset > 0;
  const canScrollRight = offset < maxOffset;

  return (
    <section>
      {/* px-12 = w-10 button + gap-2 to align with lessons */}
      <div className="flex justify-between items-center pb-3 px-12">
        <h2 className="text-xl font-semibold">{theme.title}</h2>
        {/* TODO: Fix wherever this goes */}
        <Link to={`/curriculum/themes/${theme.id}`} className="link link-hover flex items-center gap-1 text-sm">
          View all
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="size-4">
            <path
              fillRule="evenodd"
              d="M16.28 11.47a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 0 1-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 0 1 1.06-1.06l7.5 7.5Z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
      </div>

      <div className="flex items-stretch gap-2">
        {/* Left arrow */}
        <button
          onClick={() => scroll('left')}
          className={`group w-10 shrink-0 flex items-center justify-center hover:bg-base-200 rounded transition-colors cursor-pointer ${
            canScrollLeft ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-label="Scroll left"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-8 transition-transform group-hover:scale-125"
          >
            <path
              fillRule="evenodd"
              d="M7.72 12.53a.75.75 0 0 1 0-1.06l7.5-7.5a.75.75 0 1 1 1.06 1.06L9.31 12l6.97 6.97a.75.75 0 1 1-1.06 1.06l-7.5-7.5Z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        {/* Lessons container */}
        <div ref={containerRef} className="overflow-hidden">
          <div ref={trackRef} className="flex gap-4 carousel-track" style={{ transform: `translateX(-${offset}px)` }}>
            {theme.lessons.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </div>

        {/* Right arrow */}
        <button
          onClick={() => scroll('right')}
          className={`group w-10 shrink-0 flex items-center justify-center hover:bg-base-200 rounded transition-colors cursor-pointer ${
            canScrollRight ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-label="Scroll right"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="size-8 transition-transform group-hover:scale-125"
          >
            <path
              fillRule="evenodd"
              d="M16.28 11.47a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 0 1-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 0 1 1.06-1.06l7.5 7.5Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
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
