import { IsOptional, IsString, IsUrl } from 'class-validator';

export class PluginsConfig {
  @IsOptional()
  @IsString()
  API_MICROSOFT_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  API_MICROSOFT_CLIENT_SECRET?: string;

  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'API_MICROSOFT_REDIRECT_URI must be a valid URL' })
  API_MICROSOFT_REDIRECT_URI?: string;

  @IsOptional()
  @IsString()
  API_GOOGLE_CLIENT_ID?: string;

  @IsOptional()
  @IsString()
  API_GOOGLE_CLIENT_SECRET?: string;

  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'API_GOOGLE_REDIRECT_URI must be a valid URL' })
  API_GOOGLE_REDIRECT_URI?: string;
}
