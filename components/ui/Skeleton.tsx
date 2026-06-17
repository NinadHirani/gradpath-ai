"use client";

import React from "react";

interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  borderRadius?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = "",
  width,
  height,
  borderRadius,
}) => {
  return (
    <div
      className={`animate-pulse bg-[var(--bg-tertiary)] ${className}`}
      style={{
        width: width,
        height: height,
        borderRadius: borderRadius || '8px',
      }}
    />
  );
};

export const StatSkeleton = () => (
  <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 space-y-4">
    <Skeleton height={16} width="40%" />
    <Skeleton height={32} width="60%" />
  </div>
);

export const ChartSkeleton = () => (
  <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 space-y-6">
    <div className="flex justify-between items-start">
      <div className="space-y-2 flex-1">
        <Skeleton height={20} width="30%" />
        <Skeleton height={14} width="50%" />
      </div>
      <Skeleton height={24} width="20%" borderRadius="12px" />
    </div>
    <Skeleton height={200} width="100%" />
  </div>
);

