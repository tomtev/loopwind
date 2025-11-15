# Template Validation

dsgn includes comprehensive validation to catch errors before rendering and provide helpful error messages.

## Automatic Validation

Every `dsgn render` command automatically validates:

### 1. Template Structure
- Template exports a default function
- Template has valid metadata (meta.json or export const meta)
- Template is valid TypeScript/TSX

### 2. Props Validation
- All required props are provided
- Prop types match the template's expectations
- No extra/unknown props (warning only)

### 3. Satori Compatibility
- Enhanced error messages for common Satori issues
- Suggestions for fixing rendering problems

## Validation Examples

### Missing Required Props

```bash
$ dsgn render banner-hero --props '{}'

✖ Template validation failed

  ✗ props: Missing required prop: "title"
    → Add "title" to your props: --props '{"title":"value"}'

Fix the errors above and try again.
```

### Wrong Prop Type

```bash
$ dsgn render banner-hero --props '{"title":123}'

✖ Template validation failed

  ✗ props: Prop "title" should be a string, got number
    → Change "title" to a string: "title": "value"

Fix the errors above and try again.
```

### Satori Display Flex Error

```bash
$ dsgn render my-template --props '{"title":"Test"}'

✖ Failed to render template

Error: Satori requires explicit display: flex for containers with multiple children

Suggestions:
  • Add "flex" or "flex-col" to your Tailwind classes: tw("flex items-center")
  • Or add display: flex directly: style={{ display: "flex", ...tw("...") }}
  • Every <div> with 2+ children MUST have display: flex or display: none
```

## Common Satori Issues

### Issue 1: Missing display: flex

**Error:**
```
Expected <div> to have explicit "display: flex" or "display: none"
```

**Solution:**
```tsx
// ❌ Wrong - div with multiple children
<div style={tw('p-4')}>
  <h1>Title</h1>
  <p>Description</p>
</div>

// ✅ Correct - add flex
<div style={tw('p-4 flex flex-col')}>
  <h1>Title</h1>
  <p>Description</p>
</div>
```

### Issue 2: Font Loading

**Error:**
```
No fonts are loaded. At least one font is required.
```

**Solution:**
- Check network connection (default Noto Sans loads from CDN)
- If using custom fonts, ensure font files exist
- Verify fonts are specified correctly in meta.json

### Issue 3: Invalid Color

**Error:**
```
Invalid color format
```

**Solution:**
```tsx
// ❌ Wrong - invalid color
style={{ color: 'primaryColor' }}

// ✅ Correct - use hex, rgb, or shadcn tokens
style={tw('text-primary')}
style={{ color: '#000000' }}
style={{ color: 'rgb(0,0,0)' }}
```

### Issue 4: Unsupported CSS Property

**Error:**
```
Unsupported CSS property: animation
```

**Solution:**
Satori supports a limited subset of CSS. Avoid:
- CSS animations
- CSS transitions
- Complex transforms
- Pseudo-elements (::before, ::after)

Use Tailwind utilities which are tested to work:
```tsx
// ✅ Safe Tailwind classes
tw('flex items-center justify-between p-4 rounded-xl')
tw('text-primary bg-card border shadow-lg')
```

## Debugging

### Enable Debug Mode

For full error stack traces:

```bash
DEBUG=1 dsgn render my-template --props props.json
```

This shows the original Satori error along with enhanced messages.

### Validate Without Rendering

Check template metadata only:

```bash
dsgn validate my-template
```

This validates the template's meta.json without actually rendering.

## Template Requirements

### Meta Requirements

```json
{
  "name": "template-name",         // Required
  "description": "Description",    // Required
  "type": "image",                 // Optional, defaults to "image"
  "size": {                        // Required
    "width": 1200,
    "height": 630
  },
  "props": {                       // Required
    "title": "string",             // Required prop
    "subtitle": "string?"          // Optional prop (ends with ?)
  }
}
```

### Component Requirements

```tsx
// Required: Export default function
export default function TemplateName({ title, tw }) {
  return (
    // Required: Root element with w-full h-full
    <div style={tw('w-full h-full flex items-center justify-center')}>
      {/* All containers with 2+ children need display: flex */}
      <div style={tw('flex flex-col')}>
        <h1>{title}</h1>
        <p>Description</p>
      </div>
    </div>
  );
}
```

## Type Checking

Supported prop types in meta.json:

- `"string"` - Text value
- `"number"` - Numeric value
- `"boolean"` - true/false
- `"array<string>"` - Array of strings
- Add `?` for optional: `"string?"`, `"number?"`

Example:

```json
{
  "props": {
    "title": "string",           // Required string
    "count": "number?",          // Optional number
    "tags": "array<string>?",    // Optional array
    "enabled": "boolean"         // Required boolean
  }
}
```

## Best Practices

1. **Always use tw() for styling**
   - Ensures Satori compatibility
   - Provides shadcn design tokens

2. **Add display: flex to containers**
   - Any div with 2+ children needs flex
   - Use `flex` or `flex-col` classes

3. **Use props files for complex data**
   ```bash
   dsgn render template --props props.json
   ```

4. **Test templates frequently**
   ```bash
   dsgn validate template-name
   dsgn render template-name --props test-props.json --out test.png
   ```

5. **Check error suggestions**
   - Read the suggestions carefully
   - They're specific to your error
   - Most issues have quick fixes

## Summary

dsgn's validation system:

| Feature | Benefit |
|---------|---------|
| **Pre-render validation** | Catch errors before rendering |
| **Type checking** | Ensure props match expectations |
| **Enhanced error messages** | Clear, actionable suggestions |
| **Satori compatibility checks** | Avoid common rendering issues |
| **Debug mode** | Full stack traces when needed |

Validation makes template development faster and less frustrating! 🚀
