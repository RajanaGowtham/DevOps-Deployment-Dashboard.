import React, { useEffect, useRef } from 'react';

interface TerminalProps {
  logs: string;
  isLoading?: boolean;
}

const Terminal: React.FC<TerminalProps> = ({ logs, isLoading = false }) => {
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll on logs update
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <div className="w-full bg-[#030712] border border-[#1f2937] rounded-xl overflow-hidden shadow-2xl">
      {/* Top Header Window Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0c111d] border-b border-[#1f2937]">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#ef4444]" />
          <div className="w-3 h-3 rounded-full bg-[#f59e0b]" />
          <div className="w-3 h-3 rounded-full bg-[#10b981]" />
          <span className="text-xs text-gray-500 font-mono ml-2">console.log</span>
        </div>
        <div className="text-[10px] text-gray-500 font-mono tracking-wider uppercase bg-[#1f2937]/50 px-2 py-0.5 rounded">
          sh - pipeline logs
        </div>
      </div>

      {/* Terminal Code Content */}
      <div className="p-5 font-mono text-xs text-[#d1d5db] overflow-y-auto max-h-[450px] min-h-[300px] leading-relaxed select-text bg-[#030712]">
        <pre className="whitespace-pre-wrap word-wrap break-all">
          {logs || 'No build logs recorded yet. Run a deployment pipeline to see logs.'}
          {isLoading && (
            <span className="inline-block w-2.5 h-4 bg-brand-500 ml-1 animate-pulse" />
          )}
        </pre>
        <div ref={terminalEndRef} />
      </div>
    </div>
  );
};

export default Terminal;
