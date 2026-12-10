import { Module } from '@nestjs/common';
import { CitiesModule } from '../cities/cities.module';
import { ResidentsModule } from '../residents/residents.module';
import { BedsController } from './beds.controller';
import { BuildingsController } from './buildings.controller';
import { FloorsController } from './floors.controller';
import { OccupancyController } from './occupancy.controller';
import { OccupancyService } from './occupancy.service';
import { PropertiesController } from './properties.controller';
import { PropertyService } from './property.service';
import { RoomsController } from './rooms.controller';

@Module({
  imports: [ResidentsModule, CitiesModule],
  controllers: [
    PropertiesController,
    BuildingsController,
    FloorsController,
    RoomsController,
    BedsController,
    OccupancyController,
  ],
  providers: [PropertyService, OccupancyService],
  exports: [PropertyService, OccupancyService],
})
export class PropertyModule {}
