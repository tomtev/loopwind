import type { DesignConfig } from './config.js';

export interface TemplateMeta {
  name: string;
  description: string;
  type?: "image" | "video"; // Defaults to "image"
  size: {
    width: number;
    height: number;
  };
  props: Record<string, string>; // e.g., { title: "string", subtitle: "string?" }
  video?: {
    fps: number;
    duration: number; // in seconds
  };
}

export interface TemplateProps {
  [key: string]: any;
  frame?: number; // Current frame number (for video)
  progress?: number; // Progress from 0-1 (for video)
  config?: DesignConfig; // Design configuration from dsgn.json
  tw?: (classes: string) => any; // Tailwind class converter
}

export interface Template {
  meta: TemplateMeta;
  default: (props: TemplateProps) => JSX.Element;
}

export interface RegistryTemplate {
  name: string;
  version: string;
  description: string;
  files: Array<{
    path: string;
    content: string;
  }>;
}
