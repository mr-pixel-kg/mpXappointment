import { Injectable, Logger } from '@nestjs/common';
import { Liquid } from 'liquidjs';
import sanitizeHtml from 'sanitize-html';

import {
  MAX_TEMPLATE_SIZE,
  MEMORY_LIMIT,
  PARSE_LIMIT,
  RENDER_LIMIT_MS,
  SANITIZE_OPTIONS,
} from './template-engine.constants';
import type { TemplateVariables } from '../interfaces/template-config.interface';

export interface TemplateValidationError {
  message: string;
  line?: number;
  column?: number;
}

export interface TemplateValidationResult {
  valid: boolean;
  errors?: TemplateValidationError[];
}

const SEALED_FS = {
  readFile: () => Promise.reject(new Error('Template includes are not supported')),
  readFileSync: () => {
    throw new Error('Template includes are not supported');
  },
  exists: () => Promise.resolve(false),
  existsSync: () => false,
  contains: () => Promise.resolve(false),
  containsSync: () => false,
  resolve: () => '',
  dirname: () => '',
  sep: '/',
};

@Injectable()
export class TemplateEngineService {
  private readonly logger = new Logger(TemplateEngineService.name);
  private readonly liquid: Liquid;

  constructor() {
    this.liquid = new Liquid({
      ownPropertyOnly: true,
      outputEscape: 'escape',
      strictFilters: true,
      strictVariables: false,
      relativeReference: false,
      dynamicPartials: false,
      parseLimit: PARSE_LIMIT,
      memoryLimit: MEMORY_LIMIT,
      renderLimit: RENDER_LIMIT_MS,
      fs: SEALED_FS,
    });
  }

  async render(body: string, variables: TemplateVariables): Promise<string> {
    this.assertSize(body);
    return this.sanitize(await this.renderToString(body, variables));
  }

  async renderSubject(subject: string, variables: TemplateVariables): Promise<string> {
    const rendered = await this.renderToString(subject, variables);
    return rendered.replace(/\s+/g, ' ').trim();
  }

  validate(body: string): TemplateValidationResult {
    try {
      this.assertSize(body);
      this.liquid.parse(body);
      return { valid: true };
    } catch (error) {
      return { valid: false, errors: [this.toValidationError(error)] };
    }
  }

  async validateWithRender(
    body: string,
    variables: TemplateVariables,
  ): Promise<TemplateValidationResult> {
    const parseResult = this.validate(body);
    if (!parseResult.valid) return parseResult;

    try {
      await this.render(body, variables);
      return { valid: true };
    } catch (error) {
      return { valid: false, errors: [this.toValidationError(error)] };
    }
  }

  private async renderToString(source: string, variables: TemplateVariables): Promise<string> {
    const rendered: unknown = await this.liquid.parseAndRender(source, {
      translations: variables.translations,
      data: variables.data,
    });

    return typeof rendered === 'string' ? rendered : '';
  }

  private sanitize(html: string): string {
    return sanitizeHtml(html, SANITIZE_OPTIONS);
  }

  private assertSize(body: string): void {
    if (body.length > MAX_TEMPLATE_SIZE) {
      throw new Error(`Template exceeds the maximum size of ${MAX_TEMPLATE_SIZE} characters`);
    }
  }

  private toValidationError(error: unknown): TemplateValidationError {
    if (!(error instanceof Error)) {
      return { message: 'Unknown template error' };
    }

    const { line, column } = this.toPosition(error);

    return { message: this.cleanMessage(error.message), line, column };
  }

  private toPosition(error: Error): { line?: number; column?: number } {
    const candidate = error as Error & {
      line?: number;
      col?: number;
      column?: number;
      token?: { getPosition?: () => [number, number] };
    };

    if (typeof candidate.token?.getPosition === 'function') {
      const [line, column] = candidate.token.getPosition();
      if (typeof line === 'number' && typeof column === 'number') return { line, column };
    }

    const line = typeof candidate.line === 'number' ? candidate.line : undefined;
    const column =
      typeof candidate.col === 'number'
        ? candidate.col
        : typeof candidate.column === 'number'
          ? candidate.column
          : undefined;

    return { line, column };
  }

  private cleanMessage(message: string): string {
    const [firstLine] = message.split('\n');
    return firstLine.replace(/,\s*line:\d+,\s*col:\d+$/, '').trim();
  }
}
