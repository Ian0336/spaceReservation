"use client";
import React from 'react'
import Sidebar from "./Sidebar";
import Link from "next/link";
import { useState } from "react";

function GlobalSidebar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  return (
    <Sidebar
      open={isSidebarOpen}
      onOpen={() => setIsSidebarOpen(true)}
      onClose={() => setIsSidebarOpen(false)}
    >
      <nav>
        <ul className="space-y-2">
          <li>
            <Link className="underline" href="/" onClick={() => setIsSidebarOpen(false)}>
              Home
            </Link>
          </li>
          <li>
            <Link className="underline" href="/reservations" onClick={() => setIsSidebarOpen(false)}>
              My reservations
            </Link>
          </li>
          <li>
            <Link className="underline" href="/admin" onClick={() => setIsSidebarOpen(false)}>
              Admin Page
            </Link>
          </li>
        </ul>
      </nav>
    </Sidebar>
  )
}

export default GlobalSidebar