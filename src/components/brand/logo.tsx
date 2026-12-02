import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Logo({ href = "/", size = "md", className }: LogoProps) {
  const sizeClasses = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl",
  }[size];

  const content = (
    <span
      className={cn(
        "font-heading font-extrabold tracking-tight text-[#241A16] inline-flex items-baseline select-none",
        sizeClasses,
        className
      )}
    >
      sakuin<span className="text-[#E99B35]">.</span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
