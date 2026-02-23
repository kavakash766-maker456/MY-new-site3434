"use client";
import React, { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import Skeleton from '../../../components/Skeleton';
import StripeCheckout from '../../../components/StripeCheckout';

function CreateJobForm({ onCreated }: { onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(5);
  async function submit(e: any) {
    e.preventDefault();
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs`, { method: 'POST', headers: { 'Content-Type':'application/json', Authorization: `Bearer ${localStorage.getItem('access')}` }, body: JSON.stringify({ title, description, price }) });
    setTitle(''); setDescription(''); setPrice(5); onCreated();
  }
  return (
    <form onSubmit={submit} className="p-4 border rounded space-y-2">
      <input className="w-full p-2 border" placeholder="Title" value={title} onChange={(e)=>setTitle(e.target.value)} />
      <textarea className="w-full p-2 border" placeholder="Description" value={description} onChange={(e)=>setDescription(e.target.value)} />
      <div className="flex items-center gap-2">
        <input type="number" className="p-2 border" value={price} onChange={(e)=>setPrice(Number(e.target.value))} />
        <button className="px-3 py-2 bg-indigo-600 text-white rounded">Create Job</button>
      </div>
    </form>
  );
}

export default function EmployerDashboard() {
  const [jobs, setJobs] = useState<any[] | null>(null);
  useEffect(() => { api('/api/jobs').then(setJobs).catch(()=>setJobs([])); }, []);
  return (
    <div>
      <h1 className="text-2xl font-semibold">Employer Dashboard</h1>
      <section className="mt-6">
        <CreateJobForm onCreated={() => api('/api/jobs').then(setJobs).catch(()=>setJobs([]))} />
      </section>

      <section className="mt-6 space-y-4">
        {jobs === null ? (
          <Skeleton className="h-24 w-full" />
        ) : jobs.length === 0 ? (
          <div className="p-4 border rounded">No posted jobs</div>
        ) : (
          jobs.map((j) => (
            <div key={j.id} className="p-4 border rounded flex justify-between items-center">
              <div>
                <h3 className="font-medium">{j.title}</h3>
                <p className="text-sm text-gray-600">{j.description}</p>
              </div>
              <div className="text-right space-y-2">
                <div>${(j.price/100).toFixed(2)}</div>
                <StripeCheckout jobId={j.id} />
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
