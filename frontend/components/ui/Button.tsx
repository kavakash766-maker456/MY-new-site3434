"use client";
import React from 'react';

export default function Button({ children, onClick, className = '' }: any) {
  return (
    <button onClick={onClick} className={`px-4 py-2 bg-indigo-600 text-white rounded ${className}`}>
      {children}
    </button>
  );
}
