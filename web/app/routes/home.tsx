// import { Welcome } from '../welcome/welcome';

import ProfilePage from '~/profilepage/profile';

export function meta() {
  return [{ title: 'New React Router App' }, { name: 'description', content: 'Welcome to React Router!' }];
}

export default function Home() {
  // return <Welcome />;
  return <ProfilePage />;
}
