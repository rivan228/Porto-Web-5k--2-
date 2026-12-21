"use client";

export default function PageTransition({ children }) {
  return (
    <div style={{ width: "100%", maxWidth: "100%", overflowX: "clip" }}>
      {children}
    </div>
  );
}
