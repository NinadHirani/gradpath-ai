import React from "react";

export default function ResponseTimePromise() {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
      </span>
      <span>
        Support Promise: We reply within{" "}
        <strong className="font-semibold">TODO(gradpath): confirm hours (e.g. 24 hours)</strong>
      </span>
    </div>
  );
}
