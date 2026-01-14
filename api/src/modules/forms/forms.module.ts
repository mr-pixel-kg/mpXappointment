import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MembershipsModule } from '../memberships/memberships.module';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';
import { FormsController } from './forms.controller';
import { FormsService } from './forms.service';
import { FormMembersService } from './form-members.service';

@Module({
  imports: [TypeOrmModule.forFeature([Form, FormMember]), forwardRef(() => MembershipsModule)],
  controllers: [FormsController],
  providers: [FormsService, FormMembersService],
  exports: [FormsService, FormMembersService, TypeOrmModule],
})
export class FormsModule {}
