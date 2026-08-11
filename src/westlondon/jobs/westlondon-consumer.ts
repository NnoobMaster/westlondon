// import { Process, Processor } from "@nestjs/bull";
// import { Job } from "bull";
// import { WestlondonService } from "../westlondon.service";

// @Processor('automation-queue-authlogin')
// class WestlondonAutomationConsumer {

//     constructor(
//         private readonly WestlondonService: WestlondonService
//     ) { }

//     @Process('automation-job-westlondon')
//     async startAutomation(westLondonDto: Job<any>) {
//         try {
//             await this.WestlondonService.startAutomation(westLondonDto.data);
//         } catch (error) {
//             console.log(error)
//         }
//     }
// }

// export { WestlondonAutomationConsumer }