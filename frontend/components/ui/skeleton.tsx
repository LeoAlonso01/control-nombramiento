import { cn } from "cn";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block rounded-md bg-slate-200 motion-safe:animate-pulse", className)} />;
}

export function PendingSkeleton({ message }: { message: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <Skeleton className="size-3 shrink-0 bg-current opacity-50" />
      {message}
    </span>
  );
}
