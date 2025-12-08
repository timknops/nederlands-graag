import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router';
import type { Theme } from '~/types/curriculum';
import LessonCard from './Lessoncard';
import ScrollButton from './ScrollButton';

export default function ThemeRow({ theme }: { theme: Theme }) {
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
      <div className="flex justify-between items-center px-12">
        <h2 className="text-xl font-semibold">{theme.title}</h2>
        {/* TODO: Fix wherever this goes */}
        {/* <Link to={`/curriculum/themes/${theme.id}`} className="link link-hover flex items-center gap-1 text-sm"> */}
        <Link to={`/this/is/a/test`} className="link link-hover flex items-center gap-1 text-sm">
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
        <ScrollButton direction="left" onClick={() => scroll('left')} visible={canScrollLeft} />

        {/* Lessons container */}
        <div ref={containerRef} className="overflow-hidden">
          <div
            ref={trackRef}
            className="flex gap-4 carousel-track pt-4"
            style={{ transform: `translateX(-${offset}px)` }}
          >
            {theme.lessons.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </div>

        <ScrollButton direction="right" onClick={() => scroll('right')} visible={canScrollRight} />
      </div>
    </section>
  );
}
