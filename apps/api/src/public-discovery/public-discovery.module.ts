import { Module } from '@nestjs/common';
import { CitiesModule } from '../cities/cities.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PublicDiscoveryController } from './public-discovery.controller';
import { PublicDiscoveryService } from './public-discovery.service';

@Module({
  imports: [PrismaModule, CitiesModule],
  controllers: [PublicDiscoveryController],
  providers: [PublicDiscoveryService],
  exports: [PublicDiscoveryService],
})
export class PublicDiscoveryModule {}
