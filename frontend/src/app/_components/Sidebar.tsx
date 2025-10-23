"use client";

import React from "react";

export type SidebarProps = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  title?: string;
  children?: React.ReactNode;
};

export default function Sidebar({
  open,
  onOpen,
  onClose,
  title = "Sidebar",
  children,
}: SidebarProps) {
  return (
    <>
      <button
        aria-label="Open sidebar"
        className="fixed right-3 bottom-20 z-20 sm:top-3 sm:bottom-auto  rounded-full bg-primary text-primary-foreground shadow px-3 py-2 activate:scale-95 active:bg-primary/90 transition-all duration-300"
        onClick={onOpen}
      >
        ☰
      </button>

      {open && (
        <button
          aria-label="Close sidebar backdrop"
          className="fixed inset-0 bg-black/40 z-30"
          onClick={onClose}
        />
      )}

      <aside
        aria-hidden={!open}
        className={`fixed right-0 top-0 h-full w-72 max-w-[80%] flex flex-col justify-between md:justify-start z-40 bg-card text-foreground border-l border-border shadow-xl transform transition-all duration-300 ${
          open ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
        }`}
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>

        <div className="p-4 text-sm">{children}</div>
      </aside>
    </>
  );
}
