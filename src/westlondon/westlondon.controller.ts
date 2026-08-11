import { Body, Controller, HttpCode, HttpException, HttpStatus, Post, Version } from "@nestjs/common";
import { S3StorageService } from 'src/s3-storage/s3-storage.service';
import { WestlondonService } from "./westlondon.service";
import { westLondonResponse } from "./westlondon.response";
import { remote, Key } from 'webdriverio';
import * as moment from 'moment';
// import { WestlondonAutomationService } from './jobs/westlondon-producer-service';

@Controller('westlondonprocess')
export class WestlondonController {
    constructor(
        // private readonly WestlondonAutomationService: WestlondonAutomationService,
        private readonly WestlondonService: WestlondonService,

        private S3StorageService: S3StorageService
    ) { }

    private browser: any
    private westlondonDto: any
    private operationStatus: any
    private errorMsg: any;
    private applicationID: string
    @Version('1')
    @Post('add-to-queue')
    @HttpCode(HttpStatus.OK)
    async startAutomation(@Body() westlondonDto: any) {
        try {
            westLondonResponse.cams_id = westlondonDto.cams_id;
            // const data = await this.WestlondonAutomationService.westLondonAutomation(westlondonDto);
            const data = await this.WestlondonService.startAutomation(westlondonDto);

            return {
                "statusCode": HttpStatus.OK,
                "message": "Process added in queue.",
                "data": westLondonResponse
            }
        } catch (error) {
            console.log(error)
            // await this.browser.deleteSession();
            throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
        }
    }


}