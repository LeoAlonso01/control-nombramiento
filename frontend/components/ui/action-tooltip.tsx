"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";

type ActionTooltipProps = {
  label: string;
  children: ReactElement;
  side?: Tooltip.Positioner.Props["side"];
  disabled?: boolean;
};

export function ActionTooltip({ label, children, side = "top", disabled = false }: ActionTooltipProps) {
  return (
    <Tooltip.Root disabled={disabled}>
      <Tooltip.Trigger aria-label={label} delay={250} render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={6} className="z-50">
          <Tooltip.Popup className="rounded-md bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-md">
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
