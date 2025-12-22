import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { useDynamicTitle } from '~/lib/title-context';

export default function Theme() {
  const { id } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ['curriculum-theme', id],
    queryFn: () => Promise.resolve({ id, name: `Theme ${id}`, description: `Description for theme ${id}` }),
    staleTime: 1000 * 60 * 5,
  });

  const title = data?.name ? `Lessons in Theme: '${data.name}'` : 'Theme';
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
      <h1>{data.name}</h1>
      <p>{data.description}</p>
    </div>
  );
}
