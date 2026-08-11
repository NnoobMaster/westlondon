import { Module } from '@nestjs/common';
import { WestlondonService } from './westlondon.service';
import { WestlondonController } from './westlondon.controller';
import { S3StorageService } from 'src/s3-storage/s3-storage.service';
import { HttpModule } from '@nestjs/axios';
// import { WestlondonAutomationService } from './jobs/westlondon-producer-service';
// import { WestlondonAutomationConsumer } from './jobs/westlondon-consumer';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    ConfigModule.forRoot(),
    // BullModule.forRoot({
    //   redis: {
    //     host: process.env.REDIS_HOST,
    //     port: Number(process.env.REDIS_PORT),
    //   }
    // }),
    // BullModule.registerQueue({
    //   name: process.env.REDIS_JOB_NAME,
    //   defaultJobOptions: {
    //     attempts: 1,
    //     removeOnComplete: true,
    //     removeOnFail: true
    //   }
    // }),
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
  ],
  controllers: [WestlondonController],
  providers: [WestlondonService, S3StorageService/*, WestlondonAutomationService, WestlondonAutomationConsumer*/],
})
export class WestlondonModule { }
