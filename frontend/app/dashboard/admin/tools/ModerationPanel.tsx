"use client";
import React, { useEffect, useState } from 'react';
import { api } from '../../../../lib/api';

export default function ModerationPanel() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  async function load() {
    setJobs(await api('/api/jobs').catch(()=>[]));
    setWithdrawals(await api('/api/admin/withdrawals').catch(()=>[]));
    setUsers(await api('/api/admin/users').catch(()=>[]));
    setTransactions(await api('/api/admin/transactions').catch(()=>[]));
  }
  useEffect(() => { load(); }, []);

  async function approveJob(id: string) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs/${id}/approve`, { method: 'POST', headers: { 'Content-Type':'application/json', Authorization: `Bearer ${localStorage.getItem('access')}` } });
    load();
  }

  async function approveWithdrawal(id: string) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/withdrawals/${id}/approve`, { method: 'POST', headers: { 'Content-Type':'application/json', Authorization: `Bearer ${localStorage.getItem('access')}` } });
    load();
  }

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-xl font-semibold">Jobs</h3>
        <div className="mt-2 space-y-2">
          {jobs.map(j => (
            <div key={j.id} className="p-3 border rounded flex justify-between">
              <div>
                <div className="font-medium">{j.title}</div>
                <div className="text-sm text-gray-600">{j.description}</div>
                <div className="text-sm text-gray-500">Status: {j.status}</div>
              </div>
              <div className="space-y-2">
                {j.status === 'PENDING' && <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={()=>approveJob(j.id)}>Approve</button>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-xl font-semibold">Withdrawal Requests</h3>
        <div className="mt-2 space-y-2">
          {withdrawals.map(w => (
            <div key={w.id} className="p-3 border rounded flex justify-between">
              <div>{w.user?.email} - ${(w.amount/100).toFixed(2)}</div>
              <div><button className="px-3 py-1 bg-indigo-600 text-white rounded" onClick={()=>approveWithdrawal(w.id)}>Approve</button></div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-xl font-semibold">Users</h3>
        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
          {users.map(u => (
            <div key={u.id} className="p-3 border rounded">{u.email} — {u.role}</div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-xl font-semibold">Recent Transactions</h3>
        <div className="mt-2 space-y-2">
          {transactions.map(t => (
            <div key={t.id} className="p-2 border rounded">{t.type} — ${(t.amount/100).toFixed(2)} — {t.status}</div>
          ))}
        </div>
      </section>
    </div>
  );
}
