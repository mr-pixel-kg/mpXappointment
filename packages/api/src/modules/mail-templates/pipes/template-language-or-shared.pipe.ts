import { Injectable, NotFoundException } from '@nestjs/common';
import type { PipeTransform } from '@nestjs/common';

import { SUPPORTED_TEMPLATE_LANGUAGES } from '../../mail/template-engine/template-engine.constants';
import type { SupportedTemplateLanguage } from '../../mail/template-engine/template-engine.constants';

export const SHARED_LANGUAGE_SEGMENT = 'shared';

@Injectable()
export class TemplateLanguageOrSharedPipe
  implements PipeTransform<string, SupportedTemplateLanguage | null>
{
  transform(value: string): SupportedTemplateLanguage | null {
    const language = value?.toLowerCase();

    if (language === SHARED_LANGUAGE_SEGMENT) return null;

    if (!SUPPORTED_TEMPLATE_LANGUAGES.includes(language as SupportedTemplateLanguage)) {
      throw new NotFoundException(
        `Unsupported language, expected one of: ${SUPPORTED_TEMPLATE_LANGUAGES.join(', ')}, ${SHARED_LANGUAGE_SEGMENT}`,
      );
    }

    return language as SupportedTemplateLanguage;
  }
}
