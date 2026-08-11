import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WestlondonModule } from './westlondon/westlondon.module';
import { S3StorageService } from './s3-storage/s3-storage.service';
import { HttpModule } from "@nestjs/axios";

@Module({
  imports: [
    ConfigModule.forRoot(),
    WestlondonModule,
    HttpModule
  ],
  controllers: [],
  providers: [S3StorageService],
})
export class AppModule { }
