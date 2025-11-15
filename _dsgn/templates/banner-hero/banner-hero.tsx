import React from 'react';

export const meta = {
  name: "banner-hero",
  description: "A hero banner with shadcn design system",
  type: "image",
  size: {
    width: 1600,
    height: 900
  },
  props: {
    title: "string",
    subtitle: "string?",
    image: "string?"
  }
};

interface BannerHeroProps {
  title: string;
  subtitle?: string;
  image?: string;
  config?: any;
  tw?: (classes: string) => any;
}

export default function BannerHero({
  title,
  subtitle,
  image,
  config,
  tw = (classes: string) => ({})
}: BannerHeroProps) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center p-20 bg-background')}>
      <div style={tw('bg-card rounded-xl p-16 border flex flex-col')}>
        <h1 style={tw('text-8xl font-bold mb-5 text-foreground')}>
          {title}
        </h1>

        {subtitle && (
          <p style={tw('text-4xl text-muted-foreground')}>
            {subtitle}
          </p>
        )}

        {image && (
          <img
            src={image}
            style={{
              ...tw('rounded-lg mt-10'),
              width: '192px',
            }}
          />
        )}
      </div>
    </div>
  );
}
