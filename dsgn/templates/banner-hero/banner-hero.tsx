import React from 'react';

export const meta = {
  name: "banner-hero",
  description: "A hero banner with gradient background",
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
  const primaryColor = config?.colors?.primary || '#667eea';
  const secondaryColor = config?.colors?.secondary || '#764ba2';

  return (
    <div
      style={{
        ...tw('w-full h-full flex flex-col justify-center p-20 text-white'),
        background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
      }}
    >
      <h1 style={tw('text-8xl font-bold mb-5')}>
        {title}
      </h1>

      {subtitle && (
        <p style={tw('text-4xl opacity-90')}>
          {subtitle}
        </p>
      )}

      {image && (
        <img
          src={image}
          style={{
            ...tw('rounded-xl mt-10'),
            width: '192px',
          }}
        />
      )}
    </div>
  );
}