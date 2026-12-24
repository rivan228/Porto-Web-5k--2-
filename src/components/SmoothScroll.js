"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Scroll native browser, tanpa Lenis. Lenis menggerakkan scroll lewat JS
// tiap frame sehingga halaman berat (backdrop blur, glow, iframe peta)
// harus dicat ulang terus di main thread — hasilnya teks dobel/ghosting
// dan scroll terasa keset saat digeser cepat di desktop.
export default function SmoothScroll({ children }) {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return children;
}
