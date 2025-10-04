import { Controller, Get, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { readFileSync, readdirSync } from 'fs';
import { join, resolve } from 'path';
import * as Handlebars from 'handlebars';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';

@Controller('mail')
@Auth(AuthType.None)
export class MailController {
  @Get('preview/*templatePath')
  previewTemplate(
    @Param('templatePath') templatePath: string,
    @Res() res: Response,
  ) {
    const hbs = Handlebars.create();

    const layoutsDir = join(__dirname, 'templates', 'layouts');
    const files = readdirSync(layoutsDir);
    files.forEach((file) => {
      if (file.endsWith('.hbs')) {
        const name = file.replace('.hbs', '');
        const content = readFileSync(join(layoutsDir, file), 'utf-8');
        hbs.registerPartial(name, content);
      }
    });

    const normalizedPath = templatePath.replace(/,/g, '/');
    const templateFullPath = resolve(
      __dirname,
      'templates',
      `${normalizedPath}.hbs`,
    );

    const templateContent = readFileSync(templateFullPath, 'utf-8');
    const template = hbs.compile(templateContent);
    const html = template({});

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  }
}
