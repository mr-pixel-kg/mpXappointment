import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { I18nModule as NestI18nModule, I18nJsonLoader } from 'nestjs-i18n';
import i18nConfig, { i18nResolvers } from '@/config/i18n.config';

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
          useFactory: (config: ConfigType<typeof i18nConfig>) => ({
            fallbackLanguage: config.fallbackLanguage,
            loaderOptions: config.loaderOptions,
            resolvers: i18nResolvers,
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
