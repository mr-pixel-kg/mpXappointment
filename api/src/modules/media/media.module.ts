import { Global, Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { Media } from './entities/media.entity';
import { MediaService } from './media.service';
import { MediaUrlHolder } from './media-url.holder';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Media]), AuditModule],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule implements OnModuleInit {
  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    MediaUrlHolder.initialize(this.configService);
  }
}
