import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import {
  I18nModule as NestI18nModule,
  I18nJsonLoader,
  AcceptLanguageResolver,
  HeaderResolver,
} from 'nestjs-i18n';
import i18nConfig from '@/config/i18n.config';

@Global()
@Module({})
export class I18nModule {
  static forRoot() {
    return {
      module: I18nModule,
      imports: [
        ConfigModule.forFeature(i18nConfig),
        NestI18nModule.forRootAsync({
          imports: [ConfigModule.forFeature(i18nConfig)],
          inject: [i18nConfig.KEY],
          resolvers: [new HeaderResolver(['x-locale']), AcceptLanguageResolver],
          useFactory: (config: ConfigType<typeof i18nConfig>) => ({
            fallbackLanguage: config.fallbackLanguage,
            loaderOptions: config.loaderOptions,
            loader: I18nJsonLoader,
            viewEngine: 'hbs',
            typesOutputPath:
              process.env.NODE_ENV === 'development'
                ? './src/i18n/generated/i18n.generated.ts'
                : undefined,
          }),
        }),
      ],
      exports: [NestI18nModule],
    };
  }
}
