import { Injectable } from '@nestjs/common';
import { S3Client, S3, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { PassThrough } from "stream";
import * as moment from 'moment';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import { join } from 'path';


@Injectable()
export class S3StorageService {
    private S3: S3Client;
    private BUCKET: string;
    private signedUrlExpireSeconds: any

    constructor() {
        this.S3 = new S3Client({
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            },
            region: process.env.AWS_S3_REGION
        }) || new S3({
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
            },
            region: process.env.AWS_S3_REGION
        });
        this.BUCKET = process.env.AWS_S3_BUCKET;
        this.signedUrlExpireSeconds = moment(moment()).add(5, 'minutes')
    }

    async upload(file: any) {
        const { S3FileName } = file;
        await this.uploadS3(file.buffer, this.BUCKET, S3FileName);
    }

    async uploadS3(file: any, bucket: string, name: string) {
        const params = {
            Bucket: bucket,
            Key: name,
            Body: file,
            ContentType: file.mimetype
        };

        try {
            const parallelUploads3 = new Upload({
                client: this.S3,
                params: params,
                queueSize: 4, // optional concurrency configuration
                partSize: 1024 * 1024 * 5, // optional size of each part, in bytes, at least 5MB
                leavePartsOnError: false, // optional manually handle dropped parts
            });
            await parallelUploads3.done();
        } catch (e) {
            console.log(e);
        }
    }

    uploadFromStream({ fileName, mimeType }: { fileName: string; mimeType: string }) {
        var pass = new PassThrough();
        const params = {
            Bucket: this.BUCKET,
            Key: fileName,
            Body: pass,
            ContentType: mimeType
        };

        try {
            const parallelUploads3 = new Upload({
                client: this.S3,
                params: params
            });
            parallelUploads3.done();
        } catch (e) {
            console.log(e);
        }
        return pass;
    }

    async getSignedURL(fileName: string) {
        return new Promise(async (resolve, reject) => {
            const command = new GetObjectCommand({
                Bucket: this.BUCKET,
                Key: fileName,
                ResponseExpires: this.signedUrlExpireSeconds
            });
            try {
                const response = await this.S3.send(command);
                // The Body object also has 'transformToByteArray' and 'transformToWebStream' methods.
                const signedURL = await response.Body.transformToString();
                resolve(signedURL);
            } catch (err) {
                console.error(err);
            }
        });
    }

    async downloadFileFromS3(remoteFilePath: string, camsID: string) {
        return new Promise(async (resolve, reject) => {
            const command = new GetObjectCommand({
                Bucket: this.BUCKET,
                Key: remoteFilePath
            });
            try {
                const s3Result = await this.S3.send(command);

                if (!s3Result.Body) {
                    throw new Error('received empty body from S3');
                }

                let localFolderPath = "./application-files/" + camsID + "/";
                if (!fs.existsSync(localFolderPath)) {
                    fs.mkdirSync(localFolderPath, { recursive: true });
                }
                let fileName = path.basename(remoteFilePath);
                let uploadedFilePath = join(process.cwd(), localFolderPath, fileName);
                const fileStream = s3Result.Body;
                const writeStream = fs.createWriteStream(uploadedFilePath);
                const readStream = fileStream as Readable;
                readStream.pipe(writeStream);
                writeStream.on('finish', () => {
                    resolve(uploadedFilePath);
                })                
            } catch (err) {
                console.error(err);
            }
        });
    }
}
