"use client";
import React, { useEffect, useState } from 'react';
import { useSocket } from './SocketProvider';

export default function Notifications() {
  const socket = useSocket();
  const [list, setList] = useState<any[]>([]);
  useEffect(() => {
    if (!socket) return;
    socket.on('notification', (n: any) => setList((s) => [n, ...s]));
    return () => { socket.off('notification'); };
  }, [socket]);

  return (
    <div className="fixed right-4 top-16 w-80 space-y-2 z-50">
      {list.map((n) => (
        <div key={n.id} className="p-3 bg-white border rounded shadow-sm">
          <div className="font-semibold">{n.title}</div>
          <div className="text-sm text-gray-600">{n.body}</div>
        </div>
      ))}
    </div>
  );
}
