import { useQuery } from '@tanstack/react-query';

async function fetchDbData() {
  return new Promise<{ message: string }>((resolve) => setTimeout(() => resolve({ message: 'Hello from db!' }), 700));
}

export default function ThisIsATest() {
  const { data, error, isLoading } = useQuery({
    queryKey: ['test-db'],
    queryFn: fetchDbData,
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }
  if (error) {
    return <div>Error loading data</div>;
  }

  return <div>{data?.message}</div>;
}
