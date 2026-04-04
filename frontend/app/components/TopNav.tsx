"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function TopNav() {
  const path = usePathname();

  return (
    <nav className="absolute top-0 left-0 right-0 z-20 flex justify-between items-center px-8 pt-10">
      <Link
        href="/"
        className={`text-sm font-semibold tracking-widest uppercase transition-opacity ${
          path === "/" ? "text-white opacity-100" : "text-white opacity-40"
        }`}
      >
        Camera
      </Link>
      <Link
        href="/verify"
        className={`text-sm font-semibold tracking-widest uppercase transition-opacity ${
          path === "/verify" ? "text-white opacity-100" : "text-white opacity-40"
        }`}
      >
        Verify
      </Link>
    </nav>
  );
}
