"use client";
import React, { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import Skeleton from '../../../components/Skeleton';
import ModerationPanel from './tools/ModerationPanel';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any | null>(null);
  useEffect(() => { api('/api/admin/stats').then(setStats).catch(()=>setStats({})); }, []);
  return (
    <div>
      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
      <section className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats === null ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            <div className="p-4 border rounded">Users: {stats.users}</div>
            <div className="p-4 border rounded">Jobs: {stats.jobs}</div>
            <div className="p-4 border rounded">Revenue: ${(stats.revenue/100).toFixed(2)}</div>
          </>
        )}
      </section>

      <section className="mt-8">
        <ModerationPanel />
      </section>
    </div>
  );
}
