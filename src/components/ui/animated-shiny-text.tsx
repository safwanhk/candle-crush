import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type FC,
} from "react";
import { cn } from "@/lib/utils";

export interface AnimatedShinyTextProps
  extends ComponentPropsWithoutRef<"span"> {
  shimmerWidth?: number;
}

export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth = 120,
  ...props
}) => {
  return (
    <span
      style={
        {
          "--shiny-width": `${shimmerWidth}px`,
        } as CSSProperties
      }
      className={cn(
        "inline-flex max-w-md items-center",
        "animate-shiny-text bg-clip-text text-transparent bg-no-repeat [background-size:var(--shiny-width)_100%] [background-position:0_0]",
        "bg-gradient-to-r from-[rgba(139,139,163,0.55)] via-[rgba(247,247,251,0.95)] via-50% to-[rgba(139,139,163,0.55)]",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
};
