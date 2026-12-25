import { cn } from "@/shared/lib/utils";

import type { SkeletonProps } from "./skeleton.types";

/** Индикатор загрузки shadcn/ui (Skeleton). */
export const Skeleton = (props: SkeletonProps) => {
  const { className, ...rest } = props;

  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-accent", className)}
      {...rest}
    />
  );
};
