import React from 'react';

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between p-4">
      <div className="font-bold">TaskEarn Pro</div>
      <div className="space-x-4">
        <a href="/">Home</a>
        <a href="/dashboard">Dashboard</a>
      </div>
    </nav>
  );
}
