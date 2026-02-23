export async function api(path: string, opts: RequestInit = {}) {
  const url = `${process.env.NEXT_PUBLIC_API_URL}${path}`;
  const headers = opts.headers ? new Headers(opts.headers as any) : new Headers();
  const token = typeof window !== 'undefined' ? localStorage.getItem('access') : null;
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Content-Type', 'application/json');
  const res = await fetch(url, { ...opts, headers, credentials: 'include' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
