# Validation System - Implementation Summary

## What Was Added

### 1. Template Validator Module (`src/lib/template-validator.ts`)

**Features:**
- Pre-render validation of template structure
- Props type checking against meta.props
- Required props validation
- Enhanced Satori error messages with suggestions

**Functions:**
- `validateTemplateForRendering()` - Validates template and props before rendering
- `enhanceSatoriError()` - Converts Satori errors into helpful messages with suggestions

### 2. Enhanced Render Command (`src/commands/render.ts`)

**Improvements:**
- Automatic validation before rendering
- Clear error messages with suggestions
- DEBUG mode for full stack traces
- Type-safe prop validation

### 3. Comprehensive Documentation

**Created:**
- `VALIDATION.md` - Complete validation guide
- Updated `README.md` - Added validation section
- Error examples and troubleshooting

## Validation Features

### Pre-Render Validation

Checks performed before rendering:

✅ Template has default export
✅ Template has valid metadata
✅ All required props provided
✅ Prop types match expectations
✅ Template is valid TypeScript/TSX

### Enhanced Error Messages

Common errors now have helpful suggestions:

**Satori display: flex error:**
```
Error: Satori requires explicit display: flex for containers with multiple children

Suggestions:
  • Add "flex" or "flex-col" to your Tailwind classes
  • Or add display: flex directly
  • Every <div> with 2+ children MUST have display: flex
```

**Font loading error:**
```
Error: Satori requires at least one font to be loaded

Suggestions:
  • Check network connection (default font loads from CDN)
  • If using custom fonts, ensure font files exist
  • Verify fonts are specified correctly in meta.json
```

**Invalid color error:**
```
Error: Invalid color format

Suggestions:
  • Use hex colors: #000000
  • Use rgb/rgba: rgb(0,0,0)
  • Use shadcn tokens: tw("text-primary")
```

### Props Validation

Type checking for template props:

```bash
# Missing required prop
$ dsgn render template --props '{}'
✖ Missing required prop: "title"
  → Add "title" to your props: --props '{"title":"value"}'

# Wrong type
$ dsgn render template --props '{"title":123}'
✖ Prop "title" should be a string, got number
  → Change "title" to a string: "title": "value"

# Wrong array type
$ dsgn render template --props '{"tags":"not-array"}'
✖ Prop "tags" should be an array, got string
  → Change "tags" to an array: "tags": [...]
```

## Type Support

Validated prop types:
- `string` - Text values
- `number` - Numeric values
- `boolean` - true/false
- `array<string>` - Arrays
- Add `?` for optional props

## Debug Mode

Enable full error stack traces:

```bash
DEBUG=1 dsgn render template --props props.json
```

Shows:
- Enhanced error message
- Suggestions
- Original Satori error
- Full stack trace

## Testing Results

### Test 1: Missing Required Props ✅
```bash
$ dsgn render banner-hero --props '{}'
✖ Template validation failed
  ✗ props: Missing required prop: "title"
    → Add "title" to your props: --props '{"title":"value"}'
```

### Test 2: Wrong Prop Type ✅
```bash
$ dsgn render banner-hero --props '{"title":123}'
✖ Template validation failed
  ✗ props: Prop "title" should be a string, got number
    → Change "title" to a string: "title": "value"
```

### Test 3: Successful Render ✅
```bash
$ dsgn render banner-hero --props '{"title":"Test"}'
✔ Successfully rendered to banner-hero-1234.png
```

### Test 4: Satori Error Enhancement ✅
```bash
$ dsgn render shadcn-showcase --props '{"title":"Test"}'
✖ Failed to render template

Error: Satori requires explicit display: flex for containers with multiple children

Suggestions:
  • Add "flex" or "flex-col" to your Tailwind classes
  • Or add display: flex directly
  • Every <div> with 2+ children MUST have display: flex
```

## Benefits

1. **Faster Development** - Catch errors before rendering
2. **Better DX** - Clear, actionable error messages
3. **Less Frustration** - Suggestions tell you exactly what to fix
4. **Type Safety** - Props validated against template metadata
5. **Satori-Specific** - Tailored messages for common rendering issues

## Files Modified/Created

### Created:
- `src/lib/template-validator.ts` - Validation logic
- `VALIDATION.md` - Complete documentation
- `VALIDATION_SUMMARY.md` - This summary

### Modified:
- `src/commands/render.ts` - Added validation step
- `README.md` - Added validation section

## Usage Examples

### Basic Rendering (with validation)
```bash
dsgn render banner-hero --props '{"title":"Hello"}'
```

### Validation catches errors:
```bash
dsgn render banner-hero --props '{}'
# ✖ Missing required prop: "title"

dsgn render banner-hero --props '{"title":123}'
# ✖ Prop should be string, got number
```

### Debug mode:
```bash
DEBUG=1 dsgn render banner-hero --props props.json
# Shows full stack traces
```

## Summary

| Feature | Status | Description |
|---------|--------|-------------|
| **Pre-render validation** | ✅ Complete | Validates before rendering |
| **Prop type checking** | ✅ Complete | String, number, boolean, array |
| **Required props** | ✅ Complete | Checks all required props present |
| **Enhanced Satori errors** | ✅ Complete | Helpful messages with suggestions |
| **Debug mode** | ✅ Complete | Full stack traces with DEBUG=1 |
| **Documentation** | ✅ Complete | VALIDATION.md + README |

**Validation is production-ready!** 🎉

Users now get helpful, actionable error messages instead of cryptic Satori errors.
