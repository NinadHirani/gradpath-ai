"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarViewProps {
  tasks: any[];
}

export default function CalendarView({ tasks }: CalendarViewProps) {
  // Simplified month grid for v1
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).getDay();

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const padding = Array.from({ length: firstDayOfMonth }, (_, i) => null);

  const monthName = today.toLocaleString('default', { month: 'long' });

  return (
    <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-lg font-bold text-[var(--text-primary)]">{monthName} {today.getFullYear()}</h3>
        <div className="flex gap-2">
          <button className="rounded-full p-2 hover:bg-[var(--bg-tertiary)]"><ChevronLeft size={18} /></button>
          <button className="rounded-full p-2 hover:bg-[var(--bg-tertiary)]"><ChevronRight size={18} /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)] pb-2">
            {day}
          </div>
        ))}
        
        {padding.map((_, i) => <div key={`p-${i}`} className="h-14" />)}
        
        {days.map(day => {
          const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const dayTasks = tasks.filter(t => t.scheduled_date === dateStr);
          
          return (
            <div
              key={day}
              className={`relative flex h-14 flex-col items-center justify-center rounded-[8px] border transition-all ${
                day === today.getDate() 
                  ? "border-[var(--accent-blue)] bg-[rgba(16,163,249,0.05)]" 
                  : "border-[var(--border-subtle)] hover:bg-[var(--bg-tertiary)]"
              }`}
            >
              <span className={`text-sm font-bold ${day === today.getDate() ? "text-[var(--accent-blue)]" : "text-[var(--text-primary)]"}`}>
                {day}
              </span>
              <div className="flex gap-0.5 mt-1">
                {dayTasks.slice(0, 3).map((t, i) => (
                  <div 
                    key={i} 
                    className={`h-1 w-1 rounded-full ${
                      t.status === 'completed' ? "bg-[var(--accent-green)]" : "bg-[var(--accent-blue)]"
                    }`} 
                  />
                ))}
                {dayTasks.length > 3 && <div className="h-1 w-1 rounded-full bg-[var(--text-tertiary)]" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
