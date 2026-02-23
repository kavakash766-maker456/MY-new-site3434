import './globals.css';
import React from 'react';
import SocketProvider from '../components/SocketProvider';

export const metadata = {
  title: 'TaskEarn Pro',
  description: 'Micro job marketplace',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SocketProvider>
          <header className="bg-white shadow-sm p-4">TaskEarn Pro</header>
          <main className="p-6">{children}</main>
        </SocketProvider>
      </body>
    </html>
  );
}
