// import { InjectQueue } from "@nestjs/bull";
// import { Injectable } from "@nestjs/common";
// import { Queue } from "bull";

// @Injectable()
// class WestlondonAutomationService {
//     constructor(
//         @InjectQueue('automation-queue-authlogin')
//         private queue: Queue
//     ) { }

//     async westLondonAutomation(westLondonDto: any) {
//         await this.queue.add(
//             'automation-job-westlondon', westLondonDto
//         )
//     }
// }

// export { WestlondonAutomationService };