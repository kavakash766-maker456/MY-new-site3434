"use client";
import React, { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import Skeleton from '../../../components/Skeleton';
import StripeCheckout from '../../../components/StripeCheckout';

export default function WorkerDashboard() {
  const [jobs, setJobs] = useState<any[] | null>(null);
  useEffect(() => { api('/api/jobs').then(setJobs).catch(()=>setJobs([])); }, []);
  return (
    <div>
      <h1 className="text-2xl font-semibold">Worker Dashboard</h1>
      <section className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs === null ? (
          <Skeleton className="h-24 w-full" />
        ) : jobs.length === 0 ? (
          <div className="p-4 border rounded">No jobs available</div>
        ) : (
          jobs.map((j) => (
            <div key={j.id} className="p-4 border rounded">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium">{j.title}</h3>
                  <p className="text-sm text-gray-600">{j.description}</p>
                </div>
                <div className="space-y-2">
                  <div className="text-right">${(j.price/100).toFixed(2)}</div>
                  <StripeCheckout jobId={j.id} />
                  <SubmitProof jobId={j.id} onDone={() => api('/api/jobs').then(setJobs).catch(()=>setJobs([]))} />
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function SubmitProof({ jobId, onDone }: { jobId: string, onDone: () => void }) {
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  async function submit(e: any) {
    e.preventDefault();
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${jobId}/submit-proof`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('access')}` }, body: JSON.stringify({ url, note }) });
    setUrl(''); setNote(''); onDone();
  }
  return (
    <form onSubmit={submit} className="mt-2">
      <input placeholder="Proof URL" className="p-1 border" value={url} onChange={(e)=>setUrl(e.target.value)} />
      <input placeholder="Note" className="p-1 border ml-2" value={note} onChange={(e)=>setNote(e.target.value)} />
      <button className="ml-2 px-2 py-1 bg-green-600 text-white rounded">Submit</button>
    </form>
  );
}
