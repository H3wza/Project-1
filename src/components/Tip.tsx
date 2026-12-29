// Adapted from Skiper UI, skiper101 "Custom tooltip" (free version, https://skiper-ui.com), restyled for the lodge.
// Tips only appear with a mouse or keyboard, so nothing a phone user needs may live only here.
import * as Tooltip from '@radix-ui/react-tooltip';
import type { ReactElement } from 'react';

export const TipProvider = ({ children }: { children: React.ReactNode }) => <Tooltip.Provider delayDuration={250}>{children}</Tooltip.Provider>;

export function Tip({ text, children }: { text: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tip" sideOffset={6} collisionPadding={10}>
          {text}
          <Tooltip.Arrow className="tip-arrow" width={14} height={7} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
