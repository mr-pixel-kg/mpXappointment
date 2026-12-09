import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { Form } from '../forms/entities/form.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { SlugRedirect } from './entities/slug-redirect.entity';
import { SlugRedirectsController } from './slug-redirects.controller';
import { SlugRedirectsService } from './slug-redirects.service';

@Module({
  imports: [TypeOrmModule.forFeature([SlugRedirect, Organization, Calendar, CalendarForm, Form])],
  controllers: [SlugRedirectsController],
  providers: [SlugRedirectsService],
  exports: [SlugRedirectsService],
})
export class RedirectsModule {}
