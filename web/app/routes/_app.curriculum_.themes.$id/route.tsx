import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

export default function Theme() {
  const { id } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ['curriculum-theme', id],
    queryFn: () => Promise.resolve({ id, name: 'Sample Theme', description: 'This is a sample theme.' }),
    staleTime: 1000 * 60 * 5,
  });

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
