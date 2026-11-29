import { useEffect, useState } from 'react';

export type Me = { email: string | null; user: string | null };

/** The signed-in caller, from the platform's identity headers. */
export function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    fetch('/api/whoami')
      .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
      .then(setMe)
      .catch(() => setMe(null));
  }, []);
  return me;
}
