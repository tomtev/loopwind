import React from 'react';

export const meta = {
  name: "shadcn-showcase",
  description: "Showcase of shadcn design system with opacity modifiers",
  type: "image",
  size: {
    width: 1600,
    height: 900
  },
  props: {
    title: "string",
    status: "string?"
  }
};

interface ShadcnShowcaseProps {
  title: string;
  status?: string;
  config?: any;
  tw?: (classes: string) => any;
}

export default function ShadcnShowcase({
  title,
  status = "Ready",
  config,
  tw = (classes: string) => ({})
}: ShadcnShowcaseProps) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center bg-background p-20')}>
      {/* Main card */}
      <div style={tw('bg-card border rounded-xl p-16 flex flex-col')}>
        {/* Header with badge */}
        <div style={tw('flex items-center mb-8')}>
          <div style={tw('bg-primary rounded-lg p-4')}>
            <span style={tw('text-primary-foreground text-3xl font-bold')}>✓</span>
          </div>
          <div style={tw('flex flex-col ml-6')}>
            <h1 style={tw('text-7xl font-bold text-foreground mb-2')}>
              {title}
            </h1>
            <div style={tw('bg-secondary rounded-md p-2')}>
              <span style={tw('text-secondary-foreground font-medium text-xl')}>
                Status: {status}
              </span>
            </div>
          </div>
        </div>

        {/* Feature grid with different opacity levels */}
        <div style={tw('flex gap-4 mb-8')}>
          {/* Card 1 - High opacity */}
          <div style={tw('flex-1 bg-muted/90 rounded-lg p-6 border/50 flex flex-col')}>
            <div style={tw('text-muted-foreground/90 text-2xl font-semibold mb-2')}>
              Primary Feature
            </div>
            <p style={tw('text-muted-foreground/75 text-lg')}>
              Full opacity showcase
            </p>
          </div>

          {/* Card 2 - Medium opacity */}
          <div style={tw('flex-1 bg-accent/50 rounded-lg p-6 border/40 flex flex-col')}>
            <div style={tw('text-accent-foreground/80 text-2xl font-semibold mb-2')}>
              Secondary Feature
            </div>
            <p style={tw('text-muted-foreground/60 text-lg')}>
              Medium opacity
            </p>
          </div>

          {/* Card 3 - Low opacity */}
          <div style={tw('flex-1 bg-muted/30 rounded-lg p-6 border/30 flex flex-col')}>
            <div style={tw('text-foreground/70 text-2xl font-semibold mb-2')}>
              Tertiary Feature
            </div>
            <p style={tw('text-muted-foreground/50 text-lg')}>
              Subtle opacity
            </p>
          </div>
        </div>

        {/* Alert box - destructive variant */}
        <div style={tw('bg-destructive/10 border-destructive/50 rounded-lg p-4 flex flex-col')}>
          <div style={tw('text-destructive font-bold text-xl mb-1')}>
            Important Notice
          </div>
          <p style={tw('text-destructive/80 text-lg')}>
            Demonstrating destructive colors with opacity modifiers
          </p>
        </div>

        {/* Footer with subtle divider */}
        <div style={tw('border-t/20 mt-8 pt-6 flex flex-col')}>
          <div style={tw('flex justify-between items-center')}>
            <p style={tw('text-muted-foreground/60 text-sm')}>
              Powered by dsgn + shadcn/ui
            </p>
            <div style={tw('bg-primary/20 rounded-full p-2')}>
              <span style={tw('text-primary font-medium text-sm')}>
                v1.0.0
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
