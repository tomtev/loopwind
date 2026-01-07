/**
 * Publish command - publish template to Loopwind Platform
 */

import chalk from 'chalk';
import ora from 'ora';
import { existsSync } from 'fs';
import { basename, resolve, dirname } from 'path';
import { createInterface } from 'readline';
import { isAuthenticated, loadCredentials, saveCredentials } from '../lib/auth.js';
import { publishTemplate, listOrganizations, setCurrentOrg, type Organization } from '../lib/api.js';
import { bundleTemplate } from '../lib/bundler.js';
import { getTemplatePathAsync } from '../lib/utils.js';

interface PublishOptions {
  name?: string;
  org?: string;
}

/**
 * Prompt user to select from a list
 */
async function promptSelect(
  message: string,
  options: { label: string; value: string }[]
): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log(chalk.white(`\n${message}`));
  options.forEach((opt, i) => {
    console.log(chalk.dim(`  ${i + 1}) ${opt.label}`));
  });

  return new Promise((resolve) => {
    rl.question(chalk.dim('\nEnter number: '), (answer) => {
      rl.close();
      const index = parseInt(answer, 10) - 1;
      if (index >= 0 && index < options.length) {
        resolve(options[index].value);
      } else {
        resolve(options[0].value); // Default to first
      }
    });
  });
}

export async function publishCommand(
  templatePath?: string,
  options: PublishOptions = {}
): Promise<void> {
  // Check authentication
  if (!(await isAuthenticated())) {
    console.log(chalk.red('\nNot logged in.'));
    console.log(chalk.dim('Run `loopwind login` to authenticate.\n'));
    process.exit(1);
  }

  // Check for multiple organizations
  const credentials = await loadCredentials();
  let currentOrg = credentials?.organization;

  try {
    const orgs = await listOrganizations();

    if (orgs.length > 1) {
      // If --org flag provided, use it
      if (options.org) {
        const selectedOrg = orgs.find(o => o.slug === options.org || o.id === options.org || o.name === options.org);
        if (!selectedOrg) {
          console.log(chalk.red(`\nOrganization "${options.org}" not found.\n`));
          console.log(chalk.dim('Available organizations:'));
          orgs.forEach(o => console.log(chalk.dim(`  - ${o.name} (${o.slug})`)));
          process.exit(1);
        }
        currentOrg = selectedOrg;
      } else {
        // Prompt user to select org
        const selectedOrgId = await promptSelect(
          'Select organization to publish to:',
          orgs.map(o => ({
            label: `${o.name}${o.id === currentOrg?.id ? ' (current)' : ''}`,
            value: o.id,
          }))
        );
        currentOrg = orgs.find(o => o.id === selectedOrgId);
      }

      // Set the org for API requests
      if (currentOrg) {
        setCurrentOrg(currentOrg.id);
      }
      console.log(chalk.dim(`\nPublishing to: ${currentOrg?.name}\n`));
    }
  } catch {
    // If listing orgs fails, continue with current org from credentials
  }

  console.log(chalk.blue('Publishing template to Loopwind...\n'));

  const spinner = ora('Finding template...').start();

  try {
    // Find template
    let templateFile: string;
    let templateName: string;

    if (templatePath) {
      // Try to resolve the template path
      try {
        templateFile = await getTemplatePathAsync(templatePath);
        // Extract template name from path
        if (templatePath.endsWith('.tsx')) {
          templateName = options.name || basename(dirname(templateFile));
        } else {
          templateName = options.name || basename(templatePath);
        }
      } catch {
        // If not found in .loopwind, try as direct file
        if (existsSync(templatePath)) {
          templateFile = resolve(templatePath);
          templateName = options.name || basename(templateFile, '.tsx');
        } else {
          throw new Error(`Template not found: ${templatePath}`);
        }
      }
    } else {
      // Look for template in current directory
      const possibleFiles = ['template.tsx', 'index.tsx', 'og.tsx'];
      const found = possibleFiles.find((f) => existsSync(f));
      if (!found) {
        throw new Error(
          'No template specified. Provide a template path or run from a directory with template.tsx'
        );
      }
      templateFile = resolve(found);
      templateName = options.name || basename(process.cwd());
    }

    // Verify file exists
    if (!existsSync(templateFile)) {
      throw new Error(`Template file not found: ${templateFile}`);
    }

    spinner.text = `Bundling ${templateName}...`;

    // Bundle the template
    const bundleBuffer = await bundleTemplate(templateFile);
    const bundleBase64 = Buffer.from(bundleBuffer).toString('base64');

    spinner.text = `Publishing ${templateName}...`;

    // Publish to platform
    const result = await publishTemplate(templateName, bundleBase64, {
      // Could read meta from meta.json if present
    });

    spinner.succeed(chalk.green(`Published ${chalk.bold(templateName)} v${result.version}`));
    console.log();

    // Show render URL
    console.log(chalk.white('Render URL:'));
    console.log(chalk.cyan.bold(`  ${result.render_url}`));
    console.log();
    console.log(chalk.dim('Example:'));
    console.log(chalk.dim(`  ${result.render_url}?title=Hello%20World`));
    console.log();

    if (result.created) {
      console.log(chalk.dim('This is a new template. A render token has been created automatically.'));
    } else {
      console.log(chalk.dim('Template updated. Existing render URLs continue to work.'));
    }
    console.log();

  } catch (error) {
    spinner.fail(chalk.red('Publish failed'));
    console.error(chalk.red(`\nError: ${(error as Error).message}\n`));
    process.exit(1);
  }
}
