import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface TerminalProps {
  logs: LogEntry[];
}

export const Terminal: React.FC<TerminalProps> = ({ logs }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-md p-4 font-mono text-xs h-64 md:h-96 overflow-y-auto shadow-inner">
      <div className="flex flex-col gap-1">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-2 animate-fadeIn">
            <span className="text-slate-500">
              [{new Date(log.timestamp).toLocaleTimeString().split(' ')[0]}]
            </span>
            <span
              className={`${
                log.type === 'error' ? 'text-red-500' :
                log.type === 'success' ? 'text-emerald-400' :
                log.type === 'warning' ? 'text-amber-400' :
                log.type === 'action' ? 'text-cyan-400' :
                'text-slate-300'
              }`}
            >
              {log.type === 'action' && '> '}
              {log.message}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
};
