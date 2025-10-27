"use client";
import React from "react";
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
      <nav className="h-full">
        <div className="flex flex-col h-full rounded-2xl border border-border bg-card/80 p-5 shadow-lg backdrop-blur-sm">
          <header className="mb-6 border-b border-border/60 pb-4">
            <h2 className="text-lg font-semibold text-foreground">Space Reservation</h2>
            <p className="text-xs text-muted-foreground/80 mt-1">
              快速導覽預約頁面、歷史預約與管理介面。
            </p>
          </header>
          <ul className="flex-1 space-y-2">
            {[
              { href: "/", label: "首頁", description: "瀏覽所有可預約的空間" },
              {
                href: "/reservations",
                label: "我的預約",
                description: "查看與管理你的預約紀錄",
              },
              {
                href: "/admin/1",
                label: "管理後台",
                description: "新增日期、檢視時段與維護預約",
              },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setIsSidebarOpen(false)}
                  className="block rounded-xl border border-border/60 bg-background px-4 py-3 text-sm font-medium text-foreground transition hover:border-primary/60 hover:bg-primary/10 hover:text-primary"
                >
                  <span className="block">{item.label}</span>
                  <span className="mt-1 block text-xs font-normal text-muted-foreground/80">
                    {item.description}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </Sidebar>
  );
}

export default GlobalSidebar;
