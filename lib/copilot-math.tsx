import React from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export function renderMathAndText(text: string) {
  if (!text) return "";
  
  // Regex to split block math $$, \[, and inline math \(\) or single $
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\\\(.+?\\\)|\\\[[\s\S]+?\\\]|\$.+?\$)/g);
  
  return parts.map((part, index) => {
    try {
      if (part.startsWith("$$") && part.endsWith("$$")) {
        const formula = part.slice(2, -2);
        const html = katex.renderToString(formula, { displayMode: true, throwOnError: false });
        return <div key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      if (part.startsWith("\\[") && part.endsWith("\\]")) {
        const formula = part.slice(2, -2);
        const html = katex.renderToString(formula, { displayMode: true, throwOnError: false });
        return <div key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      if (part.startsWith("\\(") && part.endsWith("\\)")) {
        const formula = part.slice(2, -2);
        const html = katex.renderToString(formula, { displayMode: false, throwOnError: false });
        return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      if (part.startsWith("$") && part.endsWith("$")) {
        const formula = part.slice(1, -1);
        const html = katex.renderToString(formula, { displayMode: false, throwOnError: false });
        return <span key={index} dangerouslySetInnerHTML={{ __html: html }} />;
      }
      return <span key={index}>{part}</span>;
    } catch (e) {
      console.warn("Katex rendering error:", e);
      return <span key={index}>{part}</span>;
    }
  });
}
