"use client";

import { useEffect, useRef, useState } from "react";

// Iframe Google Maps baru dimuat saat kotaknya mendekati viewport,
// supaya JS Maps yang berat tidak ikut membebani load awal halaman.
export default function LazyMap({ src, title, className, style, onLoad, onError }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!visible) {
    return <div ref={ref} className={className} style={style} aria-hidden="true" />;
  }
  return (
    <iframe
      src={src}
      title={title}
      className={className}
      style={style}
      loading="lazy"
      allowFullScreen
      referrerPolicy="no-referrer-when-downgrade"
      onLoad={onLoad}
      onError={onError}
    />
  );
}
