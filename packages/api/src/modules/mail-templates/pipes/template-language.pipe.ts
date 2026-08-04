import { Injectable, NotFoundException } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';

import { SUPPORTED_TEMPLATE_LANGUAGES } from '../../mail/template-engine/template-engine.constants';
import type { SupportedTemplateLanguage } from '../../mail/template-engine/template-engine.constants';

@Injectable()
export class TemplateLanguagePipe implements PipeTransform<string, SupportedTemplateLanguage> {
  transform(value: string): SupportedTemplateLanguage {
    const language = value?.toLowerCase() as SupportedTemplateLanguage;

    if (!SUPPORTED_TEMPLATE_LANGUAGES.includes(language)) {
      throw new NotFoundException(
        `Unsupported language, expected one of: ${SUPPORTED_TEMPLATE_LANGUAGES.join(', ')}`,
      );
    }

    return language;
  }
}
