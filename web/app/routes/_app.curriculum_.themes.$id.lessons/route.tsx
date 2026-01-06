import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { curriculumApi } from '~/api/curriculum';
import type { RouteHandle } from '~/components/AppShell';
import { useDynamicTitle } from '~/lib/TitleContext';

// Static title shown immediately on page load, before data is fetched, avoids flash of untitled content
export const handle: RouteHandle = {
  title: 'Lessons in Theme',
};

export default function Theme() {
  const { id } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ['curriculum-theme-lessons', id],
    queryFn: () => curriculumApi.getLessonsInTheme(id!),
    staleTime: 1000 * 60 * 5,
  });

  console.log('Theme data:', data, 'Loading:', isLoading);

  const title = data?.title ? `Lessons in Theme: '${data.title}'` : 'Lessons in Theme: ';
  useDynamicTitle(title);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error loading theme.</div>;
  }

  if (!data) {
    return <div>Theme not found.</div>;
  }

  return (
    <div>
      <h1>YO</h1>
    </div>
  );
}
