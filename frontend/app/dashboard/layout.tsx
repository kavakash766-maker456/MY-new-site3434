"use client";
import React from 'react';
import Navbar from '../../components/Navbar';
import SocketProvider from '../../components/SocketProvider';
import Notifications from '../../components/Notifications';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SocketProvider>
      <Navbar />
      <div className="p-6">{children}</div>
      <Notifications />
    </SocketProvider>
  );
}
