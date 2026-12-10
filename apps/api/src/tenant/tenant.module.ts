import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { CitiesModule } from '../cities/cities.module';
import { TenantResolverService } from './tenant-resolver.service';
import { TenantMiddleware } from './tenant.middleware';
import { TenantsController } from './tenants.controller';
import { PublicProfileController } from './public-profile.controller';

@Module({
  imports: [CitiesModule],
  providers: [TenantResolverService],
  controllers: [TenantsController, PublicProfileController],
  exports: [TenantResolverService],
})
export class TenantModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
