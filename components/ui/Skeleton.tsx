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
      className={`skeleton-animate ${className}`}
      style={{
        width: width,
        height: height,
        borderRadius: borderRadius,
      }}
    />
  );
};
