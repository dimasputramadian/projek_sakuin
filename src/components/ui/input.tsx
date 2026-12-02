import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-[#241A16]/25 bg-white px-3 py-2 text-sm text-[#241A16] placeholder:text-[#9A8A81] transition-colors focus-visible:outline-none focus-visible:border-[#241A16] focus-visible:ring-1 focus-visible:ring-[#241A16] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
