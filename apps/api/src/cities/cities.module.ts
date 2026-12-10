import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PublicCitiesController } from './public-cities.controller';
import { PlatformCitiesService } from './platform-cities.service';

@Module({
  imports: [PrismaModule],
  controllers: [PublicCitiesController],
  providers: [PlatformCitiesService],
  exports: [PlatformCitiesService],
})
export class CitiesModule {}