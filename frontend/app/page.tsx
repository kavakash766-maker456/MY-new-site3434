import React from 'react';

export default function Home() {
  return (
    <div className="max-w-4xl mx-auto">
      <section className="py-16">
        <h1 className="text-4xl font-bold">TaskEarn Pro</h1>
        <p className="mt-4 text-gray-600">A scalable micro-job marketplace with escrow and admin controls.</p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 border rounded">Post jobs</div>
        <div className="p-6 border rounded">Find work</div>
        <div className="p-6 border rounded">Admin</div>
      </section>
    </div>
  );
}
