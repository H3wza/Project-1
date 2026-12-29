// Adapted from Skiper UI, skiper101 "Custom tooltip" (free version, https://skiper-ui.com), restyled for the lodge.
// Tips open when you point or use the keyboard. With `tap` they also open on a tap, so they work on phones.
import * as Tooltip from '@radix-ui/react-tooltip';
import { useState, type ReactElement } from 'react';

export const TipProvider = ({ children }: { children: React.ReactNode }) => <Tooltip.Provider delayDuration={250}>{children}</Tooltip.Provider>;

export function Tip({ text, tap, children }: { text: string; tap?: boolean; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  const press = tap ? { onPointerDown: (e: React.PointerEvent) => e.preventDefault(), onClick: (e: React.MouseEvent) => { e.preventDefault(); setOpen(true); } } : {};
  return (
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      <Tooltip.Trigger asChild {...press}>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tip" sideOffset={6} collisionPadding={10} onPointerDownOutside={() => setOpen(false)}>
          {text}
          <Tooltip.Arrow className="tip-arrow" width={14} height={7} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
