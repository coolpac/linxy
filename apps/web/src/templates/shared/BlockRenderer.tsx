"use client";

import type { ReactNode } from "react";

type LandingBlock = {
  id: string;
  type: string;
  enabled?: boolean;
  data?: Record<string, unknown>;
};

type TemplateConfig<Context = undefined> = {
  renderBlock: (block: LandingBlock, context?: Context) => ReactNode | null;
  isFilled?: (block: LandingBlock, context?: Context) => boolean;
};

export function BlockRenderer<Context = undefined>({
  blocks,
  template,
  context
}: {
  blocks: LandingBlock[];
  template: TemplateConfig<Context>;
  context?: Context;
}): JSX.Element | null {
  if (!blocks || blocks.length === 0) return null;

  return (
    <>
      {blocks
        .filter((block) => block.enabled !== false)
        .filter((block) => (template.isFilled ? template.isFilled(block, context) : true))
        .map((block, idx) => (
          <div key={block.id} style={{ animationDelay: `${idx * 50}ms`, animation: "fade-in 240ms ease forwards" }}>
            {template.renderBlock(block, context)}
          </div>
        ))}
    </>
  );
}



