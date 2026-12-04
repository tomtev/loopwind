import { checkPropSpecs } from '../lib/prop-spec.js';
import chalk from 'chalk';
import { getInstalledTemplates, loadTemplateMeta, isTemplateInstalled } from '../lib/utils.js';
import type { TemplateMeta } from '../types/template.js';

/**
 * Validate a single template's metadata
 */
function validateMeta(meta: any, templateName: string): string[] {
  const errors: string[] = [];

  // Check required fields
  if (!meta.name) errors.push('Missing required field: name');
  if (!meta.description) errors.push('Missing required field: description');

  // Check size
  if (!meta.size) {
    errors.push('Missing required field: size');
  } else {
    if (typeof meta.size.width !== 'number') errors.push('size.width must be a number');
    if (typeof meta.size.height !== 'number') errors.push('size.height must be a number');
  }

  // Check props
  if (!meta.props || typeof meta.props !== 'object') {
    errors.push('Missing or invalid field: props (must be an object)');
  }
  if (meta.props && typeof meta.props === 'object') {
    errors.push(...checkPropSpecs(meta.props));
  }

  if (meta.minCli !== undefined && !/^\d+\.\d+\.\d+$/.test(String(meta.minCli))) {
    errors.push(`minCli must be a version like '0.38.0' (got ${JSON.stringify(meta.minCli)})`);
  }

  // Check type (optional, defaults to "image")
  const validTypes = ['image', 'video', 'website'];
  if (meta.type && !validTypes.includes(meta.type)) {
    errors.push(`type must be one of: ${validTypes.join(', ')}`);
  }

  // Check type-specific settings
  if (meta.type === 'video' && !meta.video) {
    errors.push('video settings required when type is "video"');
  }

  if (meta.type === 'website' && !meta.website) {
    errors.push('website settings required when type is "website"');
  }

  if (meta.video) {
    if (typeof meta.video.fps !== 'number') {
      errors.push('video.fps must be a number');
    }
    if (typeof meta.video.duration !== 'number') {
      errors.push('video.duration must be a number');
    }
  }

  return errors;
}

export async function validateCommand(templateName?: string): Promise<void> {
  console.log(chalk.blue('\nValidating templates...\n'));

  try {
    const templatesToValidate = templateName
      ? [templateName]
      : await getInstalledTemplates();

    if (templatesToValidate.length === 0) {
      console.log(chalk.dim('No templates to validate.\n'));
      return;
    }

    let totalErrors = 0;
    let totalTemplates = 0;

    for (const name of templatesToValidate) {
      totalTemplates++;

      // Check if installed
      const installed = await isTemplateInstalled(name);
      if (!installed) {
        console.log(chalk.red(`✗ ${name}: Template not found`));
        totalErrors++;
        continue;
      }

      try {
        const meta = await loadTemplateMeta(name);
        const errors = validateMeta(meta, name);

        if (errors.length === 0) {
          console.log(chalk.green(`✓ ${name}: Valid`));
        } else {
          console.log(chalk.red(`✗ ${name}: ${errors.length} error(s)`));
          errors.forEach(err => {
            console.log(chalk.dim(`  - ${err}`));
          });
          totalErrors += errors.length;
        }
      } catch (error) {
        console.log(chalk.red(`✗ ${name}: Failed to load metadata`));
        console.log(chalk.dim(`  - ${(error as Error).message}`));
        totalErrors++;
      }
    }

    console.log();
    if (totalErrors === 0) {
      console.log(chalk.green(`All ${totalTemplates} template(s) are valid!\n`));
    } else {
      console.log(chalk.yellow(`Found ${totalErrors} error(s) in ${totalTemplates} template(s)\n`));
      process.exit(1);
    }
  } catch (error) {
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
