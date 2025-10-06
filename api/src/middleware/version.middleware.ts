import { Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class VersionMiddleware implements NestMiddleware {
  private readonly version: string;

  constructor(private configService: ConfigService) {
    this.version = this.configService.get<string>('api.version', 'unknown');
  }

  use(req: Request, res: Response, next: NextFunction) {
    res.setHeader('X-API-Version', this.version);
    next();
  }
}
