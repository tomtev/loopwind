import chalk from 'chalk';
import { getInstalledTemplates, loadTemplateMeta } from '../lib/utils.js';
import { exampleValue, type PropSpec } from '../lib/prop-spec.js';

/**
 * Generate example prop values based on prop type definitions
 */
function generateExampleProps(props: Record<string, PropSpec> | undefined): Record<string, any> {
  if (!props) return {};

  const examples: Record<string, any> = {};

  for (const [key, spec] of Object.entries(props)) {
    if (typeof spec !== 'string') {
      // Object specs (select, color, repeatable lists, ...)
      examples[key] = exampleValue(key, spec);
      continue;
    }
    const type = spec;
    const isOptional = type.endsWith('?');
    const baseType = type.replace('?', '').trim();

    // Generate example values based on type and key name
    if (baseType === 'string') {
      if (key.toLowerCase().includes('title')) {
        examples[key] = 'Hello World';
      } else if (key.toLowerCase().includes('description')) {
        examples[key] = 'This is a sample description';
      } else if (key.toLowerCase().includes('url')) {
        examples[key] = 'https://example.com';
      } else if (key.toLowerCase().includes('name')) {
        examples[key] = 'John Doe';
      } else if (key.toLowerCase().includes('email')) {
        examples[key] = 'hello@example.com';
      } else {
        examples[key] = 'Sample text';
      }
    } else if (baseType === 'number') {
      examples[key] = 42;
    } else if (baseType === 'boolean') {
      examples[key] = true;
    } else if (baseType.endsWith('[]') || baseType === 'list') {
      examples[key] = exampleValue(key, type);
    } else if (baseType.startsWith('array')) {
      examples[key] = ['Item 1', 'Item 2'];
    } else {
      examples[key] = 'value';
    }
  }

  return examples;
}

export async function listCommand(): Promise<void> {
  console.log(chalk.blue('\nInstalled Templates:\n'));

  try {
    const templates = await getInstalledTemplates();

    if (templates.length === 0) {
      console.log(chalk.dim('  No templates installed yet.'));
      console.log(chalk.dim(`  Install a template with: ${chalk.cyan('loopwind add <template>')}\n`));
      return;
    }

    for (const templateName of templates) {
      try {
        const meta = await loadTemplateMeta(templateName);

        const templateType = meta.type || 'image';
        const exampleProps = generateExampleProps(meta.props);
        const propsJson = JSON.stringify(exampleProps);

        console.log(chalk.bold.blue(`  ${meta.name}`));
        console.log(chalk.dim(`  ${meta.description}`));
        console.log(chalk.dim(`  Size: ${meta.size.width}x${meta.size.height} • Type: ${templateType}`));
        console.log();
        console.log(chalk.dim(`  Example:`));
        console.log(chalk.cyan(`    loopwind render ${templateName} '${propsJson}'`));
        console.log();
      } catch (error) {
        console.log(chalk.yellow(`  ${templateName} (metadata not found)`));
      }
    }

    console.log(chalk.dim(`Total: ${templates.length} template(s)\n`));
  } catch (error) {
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
