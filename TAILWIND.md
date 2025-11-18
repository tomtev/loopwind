# Using Tailwind Classes in Templates

## Overview

Templates can use Tailwind utility classes instead of writing inline styles! The `tw()` function is automatically provided to every template and converts Tailwind classes to inline styles that Satori can render.

## Basic Usage

```tsx
export default function MyTemplate({ title, tw }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-blue-500')}>
      <h1 style={tw('text-6xl font-bold text-white')}>
        {title}
      </h1>
    </div>
  );
}
```

## Combining with Custom Styles

You can mix Tailwind classes with custom styles using the spread operator:

```tsx
export default function MyTemplate({ title, tw, config }) {
  return (
    <div
      style={{
        ...tw('flex flex-col p-20 text-white'),
        background: `linear-gradient(135deg, ${config?.colors?.primary} 0%, ${config?.colors?.secondary} 100%)`,
      }}
    >
      <h1 style={tw('text-8xl font-bold')}>{title}</h1>
    </div>
  );
}
```

## Supported Tailwind Classes

### Layout

- **Display**: `flex`, `inline-flex`, `block`, `inline-block`, `hidden`
- **Flex Direction**: `flex-row`, `flex-col`, `flex-row-reverse`, `flex-col-reverse`
- **Justify**: `justify-start`, `justify-end`, `justify-center`, `justify-between`, `justify-around`
- **Align**: `items-start`, `items-end`, `items-center`, `items-baseline`, `items-stretch`

### Spacing

- **Padding**: `p-{n}`, `px-{n}`, `py-{n}`, `pt-{n}`, `pb-{n}`, `pl-{n}`, `pr-{n}`
- **Margin**: `m-{n}`, `mx-{n}`, `my-{n}`, `mt-{n}`, `mb-{n}`, `ml-{n}`, `mr-{n}`
- **Gap**: `gap-{n}`, `gap-x-{n}`, `gap-y-{n}`
- **Sizes**: 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 56, 64

Examples:
```tsx
tw('p-4')      // padding: 1rem
tw('px-8')     // paddingLeft: 2rem, paddingRight: 2rem
tw('m-6')      // margin: 1.5rem
tw('gap-4')    // gap: 1rem
```

### Sizing

- **Width**: `w-{n}`, `w-full`, `w-screen`
- **Height**: `h-{n}`, `h-full`, `h-screen`

Examples:
```tsx
tw('w-full')   // width: 100%
tw('h-64')     // height: 16rem
```

### Typography

- **Font Size**: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`, `text-4xl`, `text-5xl`, `text-6xl`, `text-7xl`, `text-8xl`, `text-9xl`
- **Font Weight**: `font-thin`, `font-light`, `font-normal`, `font-medium`, `font-semibold`, `font-bold`, `font-extrabold`, `font-black`
- **Text Align**: `text-left`, `text-center`, `text-right`

Examples:
```tsx
tw('text-6xl')       // fontSize: 3.75rem
tw('font-bold')      // fontWeight: 700
tw('text-center')    // textAlign: center
```

### Borders

- **Border Radius**: `rounded`, `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-full`

Examples:
```tsx
tw('rounded-lg')     // borderRadius: 0.5rem
tw('rounded-full')   // borderRadius: 9999px
```

### Effects

- **Opacity**: `opacity-{0-100}`

Examples:
```tsx
tw('opacity-50')     // opacity: 0.5
tw('opacity-90')     // opacity: 0.9
```

### Colors

- **Static Colors**: `text-white`, `text-black`, `bg-white`, `bg-black`
- **Config Colors**: `bg-primary`, `text-primary`, `bg-secondary`, etc. (from loopwind.json)

Examples:
```tsx
// Using static colors
tw('bg-black text-white')

// Using config colors (from loopwind.json)
tw('bg-primary text-secondary')
```

## Config Color Integration

The `tw()` function automatically uses colors from your `loopwind.json`:

```json
{
  "colors": {
    "primary": "#667eea",
    "secondary": "#764ba2",
    "accent": "#3b82f6"
  }
}
```

```tsx
// In your template
<div style={tw('bg-primary text-white')}>
  {/* background will be #667eea */}
</div>
```

## Complete Example

```tsx
import React from 'react';

export const meta = {
  name: "social-card",
  description: "A social media card",
  size: { width: 1200, height: 630 },
  props: { title: "string", description: "string" }
};

interface SocialCardProps {
  title: string;
  description: string;
  tw?: (classes: string) => any;
  config?: any;
}

export default function SocialCard({
  title,
  description,
  tw = (c) => ({}),
  config
}: SocialCardProps) {
  return (
    <div style={tw('w-full h-full flex flex-col justify-center items-center bg-primary text-white p-16')}>
      <h1 style={tw('text-6xl font-bold text-center mb-8')}>
        {title}
      </h1>
      <p style={tw('text-2xl text-center opacity-90')}>
        {description}
      </p>
    </div>
  );
}
```

## Fallback for Missing tw

Always provide a fallback for the `tw` function in case it's not provided:

```tsx
export default function MyTemplate({
  title,
  tw = (classes: string) => ({})  // Fallback
}: MyTemplateProps) {
  // Now tw is always safe to use
  return <div style={tw('flex items-center')}>{title}</div>;
}
```

## Extending Tailwind Support

The current implementation supports common Tailwind classes. To add more:

1. Edit `src/lib/tailwind.ts`
2. Add to `TAILWIND_MAP` or create a new parser function
3. Rebuild the CLI

Example adding a new utility:

```typescript
// In src/lib/tailwind.ts
const TAILWIND_MAP = {
  // ... existing classes
  'shadow-lg': { boxShadow: '0 10px 15px rgba(0,0,0,0.1)' },
  'shadow-xl': { boxShadow: '0 20px 25px rgba(0,0,0,0.15)' },
};
```

## Benefits

1. **Familiar Syntax**: Use the Tailwind classes you already know
2. **Cleaner Code**: Less verbose than inline styles
3. **Config Integration**: Automatic color mapping from loopwind.json
4. **Type Safe**: TypeScript support with CSSProperties
5. **Extensible**: Easy to add more utilities

## Limitations

- Satori doesn't support all CSS features (no animations, transforms are limited)
- Pseudo-classes (hover, focus) don't work (Satori renders static images)
- Some Tailwind utilities may not have equivalents yet

For advanced styling needs, combine Tailwind classes with custom inline styles!
