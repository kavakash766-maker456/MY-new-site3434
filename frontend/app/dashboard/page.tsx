import React, { useEffect, useState } from 'react';

export default function Dashboard() {
  const [jobs, setJobs] = useState<any[]>([]);
  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/jobs`).then((r) => r.json()).then(setJobs).catch(()=>{});
  }, []);
  return (
    <div>
      <h2 className="text-2xl font-semibold">Dashboard</h2>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs.length === 0 ? (
          <div className="p-4 border rounded">No jobs yet</div>
        ) : (
          jobs.map((j) => (
            <div key={j.id} className="p-4 border rounded">
              <h3 className="font-medium">{j.title}</h3>
              <p className="text-sm text-gray-600">{j.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
