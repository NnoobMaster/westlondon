import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { remote, Key } from 'webdriverio';
import { S3StorageService } from 'src/s3-storage/s3-storage.service';
import * as moment from 'moment';
import 'moment-timezone';
import { HttpService } from '@nestjs/axios';
import { westLondonResponse } from "./westlondon.response";
import { catchError, map, lastValueFrom } from 'rxjs';

@Injectable()
export class WestlondonService {
    constructor(
        private S3StorageService: S3StorageService,
        private httpService: HttpService,

    ) { }
    private browser: any;
    private westlondonDto: any;
    private operationStatus: any;
    private errorMsg: any;
    private applicationID: string;
    private logger: any;
    private westLondonResponseData: any;
    async startAutomation(westlondonDto: any) {
        this.westlondonDto = westlondonDto;
        this.errorMsg = null;
        this.westLondonResponseData = westLondonResponse
        this.browser = await remote({
            capabilities: {
                browserName: 'chrome',
                "goog:chromeOptions": {
                    args: ["--start-maximized"]
                }
            },
        });
        try {
            await this.openPortal();
            // login into university portal
            this.operationStatus = await this.performLogin();
            if (this.operationStatus.statusCode != 200) {
                await this.Logout()
                //return await this.returnResponse();
            }
            // Click on Addmission button
            this.operationStatus = await this.clickOnAddmission();
            if (this.operationStatus.statusCode != 200) {
                await this.Logout()
                //return await this.returnResponse();
            }

            this.operationStatus = await this.searchInProgressApplication();
            if (this.operationStatus.statusCode != 200) {
                await this.Logout()
                //return await this.returnResponse();
            }

            // Click on personal details edit button 
            // this.operationStatus = await this.clickEditPersonaldetails();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            // edit personal details
            // this.operationStatus = await this.personalDetails();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            //Click edit conatact details
            // this.operationStatus = await this.editContactDetails();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            //Editing Contact Details 
            // this.operationStatus = await this.contactDetails();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            //Current Correspondence Address
            // this.operationStatus = await this.currentAddress();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            //Current Email and Mobile 
            // this.operationStatus = await this.currentEmail();
            // if (this.operationStatus.statusCode != 200) {
            //     await this.Logout()
            //     //return await this.returnResponse();
            // }

            // Click On Edit Passport and Residency Details
            this.operationStatus = await this.editPassportDetails();
            if (this.operationStatus.statusCode != 200) {
                await this.Logout()
                //return await this.returnResponse();
            }

            //Input Passport Information
            this.operationStatus = await this.inputPassportInformation();
            if (this.operationStatus.statusCode != 200) {
                await this.Logout()
                //return await this.returnResponse();
            }



        } catch (error) {
            console.log(error)
            //return await this.returnResponse();
        }
    }

    async openPortal() {
        try {
            await this.browser.navigateTo(process.env.WESTLONDON_LOGIN_URL);
        } catch (error) {
            await this.browser.deleteSession();
            throw new HttpException('University Of west London portal is not accessible.', HttpStatus.BAD_REQUEST);
        }
    }
    async performLogin() {
        this.westLondonResponseData.loginStatus = 'Not processed';
        this.westLondonResponseData.cams_id = this.westlondonDto.cams_id;
        this.westLondonResponseData.searchCourse = 'Not processed';
        this.westLondonResponseData.selectCourse = 'Not processed';

        this.westLondonResponseData.application_id = 'N/A';

        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        const btnApplicantLogin = await this.browser.$$("//div[@class='sv-tiled-cop sv-tiled-cop-light-blue']//a[@class='no-underline']")[0];
        await this.waitForDisplayed(btnApplicantLogin);
        await this.browser.$(btnApplicantLogin).click();


        // username
        const txtUsername = await this.browser.$("//input[@id='MUA_CODE.DUMMY.MENSYS']");
        await this.waitForDisplayed(txtUsername);
        await txtUsername.setValue(process.env.WESTLONDON_LOGIN_ID);

        // password
        const txtPassword = await this.browser.$$("//input[@name='PASSWORD.DUMMY.MENSYS.1']")[0];
        await this.waitForDisplayed(txtPassword);
        await txtPassword.setValue(process.env.WESTLONDON_LOGIN_PWD);

        // login button
        const btnLogin = await this.browser.$$("//input[@name='BP101.DUMMY_B.MENSYS']")[0];
        await this.waitForDisplayed(btnLogin);
        await this.browser.$(btnLogin).click();


        return {
            "statusCode": HttpStatus.OK,
            "message": "Operation executed successfully.",
            "data": this.westLondonResponseData
        }

    }

    async clickOnAddmission() {
        // wait for login process to be completed
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const clickOnAddmission = await this.browser.$$("//nav[@id='sv-sidebar']//div//ul//li//a[@role='menuitem']")[0];
        await this.waitForDisplayed(clickOnAddmission);
        await this.browser.$(clickOnAddmission).click();

        //click on agent management 
        const clickOnManagement = await this.browser.$$("//ul//li//a[@id='TA_AGM']")[0];
        await this.waitForDisplayed(clickOnManagement);
        await this.browser.$(clickOnManagement).click();

        // await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        return {
            "statusCode": HttpStatus.OK,
            "message": "Operation executed successfully.",
            "data": this.westLondonResponseData
        }

    }



    //search In Progress Application
    async searchInProgressApplication() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //btn click on in progress 
        // console.log("dsafsdafasdfasfsadfasfsadfasfasfasdfasfasfasfad")
        const btnClickInProgress = "//div//input[@type='search']"
        const inputFirstNameTxt = this.westlondonDto.existingApplication.search;
        await this.browser.$$(btnClickInProgress)[0].setValue(inputFirstNameTxt);


        // click on complete button 
        const clickOnComplete = await this.browser.$$("//table//tbody//tr//td//a")[1];
        await this.waitForDisplayed(clickOnComplete);
        await this.browser.execute(async (el: any) => {
            await el.removeAttribute('target');
        }, clickOnComplete);
        await this.browser.$(clickOnComplete).click();


        // returning final output of this section
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westlondonDto
            }
        }
    }

    // Click on personal details edit button 
    async clickEditPersonaldetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        //Click on edit button
        const buttonEdit = await this.browser.$$("//table//tbody//tr//td//a")[0];
        await this.waitForDisplayed(buttonEdit);
        await this.browser.$(buttonEdit).click();
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    // Personal Details page
    async personalDetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //Have You Previously Applied to or Studied With Us?
        const previousApplied = await this.browser.$$("//select[@name='ANSWER.TTQ.MENSYS.11']")[0];
        await previousApplied.selectByVisibleText(this.westlondonDto.userDetails.previousApplication);


        //Click on next button
        const clickNext = await this.browser.$$("//input[@name='NEXT.DUMMY.MENSYS.1']")[0];
        await this.waitForDisplayed(clickNext);
        await this.browser.$(clickNext).click();

        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }


    // Edit Contact Details Button Click
    async editContactDetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        //Click on Edit Button
        const editContactDetails = await this.browser.$$("//table//tbody//tr//td//a")[1];
        await this.waitForDisplayed(editContactDetails);
        await this.browser.$(editContactDetails).click();

        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }


    // Edit Contact Details Button Click 
    async contactDetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        // select Country 
        const selectCountry = await this.browser.$$("//select[@name='ADD_CODC.ADD.MENSYS.1']")[0];
        await selectCountry.selectByVisibleText(this.westlondonDto.contactDetails.country);

        // Enter post code
        const inputPostCode = "//input[@name='ADD_PCOD.ADD.MENSYS.1']";
        const inputPostCodeTxt = this.westlondonDto.contactDetails.postcode;
        await this.browser.$$(inputPostCode)[0].setValue(inputPostCodeTxt);

        // Enter Address Line 1 
        const inputAddress = "//input[@name='ADD_ADD1.ADD.MENSYS.1']";
        const inputAddressTxt = this.westlondonDto.contactDetails.addressLine1;
        await this.browser.$$(inputAddress)[0].setValue(inputAddressTxt);

        //select City
        const inputCity = "//input[@name='ADD_ADD4.ADD.MENSYS.1']";
        const inputCityTxt = this.westlondonDto.contactDetails.city;
        await this.browser.$$(inputCity)[0].setValue(inputCityTxt);

        //State
        const inputState = "//input[@name='ADD_ADD5.ADD.MENSYS.1']";
        const inputStateTxt = this.westlondonDto.contactDetails.state;
        await this.browser.$$(inputState)[0].setValue(inputStateTxt);

        //input phone number
        const inputPhone = "//input[@name='ADD_TELN.ADD.MENSYS.1']";
        const inputPhoneTxt = this.westlondonDto.contactDetails.number;
        await this.browser.$$(inputPhone)[0].setValue(inputPhoneTxt);

        // click on next button 
        const clickNext = await this.browser.$$("//input[@name='STORE.ADD.MENSYS.1']")[0];
        await this.waitForDisplayed(clickNext);
        await this.browser.$(clickNext).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);


        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }

    }

    //Current Correspondence Address
    async currentAddress() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        // select Country 
        const selectCountry = await this.browser.$$("//select[@name='ADD_CODC.ADD.MENSYS.1']")[0];
        await selectCountry.selectByVisibleText(this.westlondonDto.correspondenceAddress.country);

        // Enter post code
        const inputPostCode = "//input[@name='ADD_PCOD.ADD.MENSYS.1']";
        const inputPostCodeTxt = this.westlondonDto.correspondenceAddress.postcode;
        await this.browser.$$(inputPostCode)[0].setValue(inputPostCodeTxt);

        // Enter Address Line 1 
        const inputAddress = "//input[@name='ADD_ADD1.ADD.MENSYS.1']";
        const inputAddressTxt = this.westlondonDto.correspondenceAddress.addressLine1;
        await this.browser.$$(inputAddress)[0].setValue(inputAddressTxt);

        //select City
        const inputCity = "//input[@name='ADD_ADD4.ADD.MENSYS.1']";
        const inputCityTxt = this.westlondonDto.correspondenceAddress.city;
        await this.browser.$$(inputCity)[0].setValue(inputCityTxt);

        //State
        const inputState = "//input[@name='ADD_ADD5.ADD.MENSYS.1']";
        const inputStateTxt = this.westlondonDto.correspondenceAddress.state;
        await this.browser.$$(inputState)[0].setValue(inputStateTxt);

        //input phone number
        const inputPhone = "//input[@name='ADD_TELN.ADD.MENSYS.1']";
        const inputPhoneTxt = this.westlondonDto.correspondenceAddress.number;
        await this.browser.$$(inputPhone)[0].setValue(inputPhoneTxt);

        // click on next button 
        const clickNext = await this.browser.$$("//input[@name='STORE.ADD.MENSYS.1']")[0];
        await this.waitForDisplayed(clickNext);
        await this.browser.$(clickNext).click();



        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }

    }


    //Current Email and Mobile
    async currentEmail() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);


        // Enter Mobile number
        const inputMobileNumber = "//input[@name='ADD_TEL2.ADD.MENSYS.1']";
        const inputMobileNumberTxt = this.westlondonDto.contactDetails.mobileNumber;
        await this.browser.$$(inputMobileNumber)[0].setValue(inputMobileNumberTxt);

        // Enter Email Adress 
        const inputEmail = "//input[@name='ADD_EMAD.ADD.MENSYS.1']";
        const inputEmailTxt = this.westlondonDto.contactDetails.emailId;
        await this.browser.$$(inputEmail)[0].setValue(inputEmailTxt);



        // click on next button 
        const clickNext = await this.browser.$$("//input[@name='STORE.ADD.MENSYS.1']")[0];
        await this.waitForDisplayed(clickNext);
        await this.browser.$(clickNext).click();



        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }

    }


    //click on edit Passport and Residency details
    async editPassportDetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        //Click on Edit Button
        const editPassportDetails = await this.browser.$$("//table//tbody//tr//td//a")[2];
        await this.waitForDisplayed(editPassportDetails);
        await this.browser.$(editPassportDetails).click();
        // console.log("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");

        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }


    //Edit Passport and Residency Details
    async inputPassportInformation() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        console.log("fasfsadfsdfasdfasfdafsadfsdafsdafkjafkljhasklfhklashdfklhkfhklashfkjahsfkjlhaskjfhkjlashfklhakfhkashfklashf");

        //Country Of Birth 
        // const buttonClick = await this.browser.$$("//div//span[@id='ANSWER_TTQ_MENSYS_3__chosenspan']")[0]
        // await this.waitForDisplayed(buttonClick);
        // await this.browser.$(buttonClick).click();
        const previousApplied = await this.browser.$$("//input[@class='chosen-search-input']")[0]
        // await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // await this.waitForDisplayed(previousApplied);
        await this.browser.$(previousApplied).setValue(this.westlondonDto.passportDetails.countryOfBirth.trim());
        await this.browser.$(previousApplied).click();



        // Enter Mobile nationality
        const legalNationality = await this.browser.$$("//input[@class='chosen-search-input']")[0];
        // await legalNationality.selectByVisibleText(this.westlondonDto.passportDetails.nationality);
        await this.browser.$(legalNationality).setValue(this.westlondonDto.passportDetails.nationality.trim());


        // Enter Passport Number
        const passportNumber = "//input[@name='ANSWER.TTQ.MENSYS.5']";
        const passportNumberTxt = this.westlondonDto.contactDetails.passportNumber;
        await this.browser.$$(passportNumber)[0].setValue(passportNumberTxt);


        //Enter date of Issue
        //date
        const issueDate = await this.browser.$$("//select[@name='SPLITDATE_D.TTQ.MENSYS.6']")[0];
        await issueDate.selectByVisibleText(this.westlondonDto.contactDetails.issueDate);
        //month
        const issueMonth = await this.browser.$$("//select[@name='SPLITDATE_M.TTQ.MENSYS.6']")[0];
        await issueMonth.selectByVisibleText(this.westlondonDto.contactDetails.issueMonth);
        //year
        const issueYear = await this.browser.$$("//select[@name='SPLITDATE_Y.TTQ.MENSYS.6']")[0];
        await issueYear.selectByVisibleText(this.westlondonDto.contactDetails.issueYear);

        //Enter date of Expiry
        //date
        const dateExpiry = await this.browser.$$("//select[@name='SPLITDATE_D.TTQ.MENSYS.7']")[0];
        await dateExpiry.selectByVisibleText(this.westlondonDto.contactDetails.dateExpiry);
        //month
        const monthExpiry = await this.browser.$$("//select[@name='SPLITDATE_M.TTQ.MENSYS.7']")[0];
        await monthExpiry.selectByVisibleText(this.westlondonDto.contactDetails.monthExpiry);
        //year
        const yearExpiry = await this.browser.$$("//select[@name='SPLITDATE_Y.TTQ.MENSYS.7']")[0];
        await yearExpiry.selectByVisibleText(this.westlondonDto.contactDetails.yearExpiry);


        //Residency Details

        //Country of Residence 
        const countryOfResidence = await this.browser.$$("//select[@name='ANSWER.TTQ.MENSYS.20']")[0];
        await countryOfResidence.selectByVisibleText(this.westlondonDto.residencyDetails.countryOfResidence);

        //Please Select What You Consider Your Residential Category To Be
        const residenceCategory = await this.browser.$$("//select[@name='ANSWER.TTQ.MENSYS.21']")[0];
        await residenceCategory.selectByVisibleText(this.westlondonDto.residencyDetails.residentialStatus);

        //Do You Have EUSS Settled or Pre-Settled Status in the UK? ANSWER.TTQ.MENSYS.22
        const statusInUk = await this.browser.$$("//select[@name='ANSWER.TTQ.MENSYS.21']")[0];
        await statusInUk.selectByVisibleText(this.westlondonDto.residencyDetails.statusInUk);

        //Do You Require a Student Visa to Study?
        const requireVisa = await this.browser.$$("//select[@name='ANSWER.TTQ.MENSYS.23']")[0];
        await requireVisa.selectByVisibleText(this.westlondonDto.residencyDetails.requireVisa);


        // click on next button 
        // const clickNext = await this.browser.$$("//input[@name='STORE.ADD.MENSYS.1']")[0];
        // await this.waitForDisplayed(clickNext);
        // await this.browser.$(clickNext).click();



        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }

    }




    //click on submit application
    async clickSubmitNewApplication() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const clickSubmitNewApplication = await this.browser.$$("//div//a[@class='sv-list-group-item sv-list-group-item-overflow']")[0];
        await this.waitForDisplayed(clickSubmitNewApplication);
        await this.browser.$(clickSubmitNewApplication).click();
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            // this.westLondonResponseData.submitNewApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    //Search for a Programme Occurrence
    async searchProgrammeOccurrence() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        // select Programme
        if (this.westlondonDto.searchProgramme.programme) {
            const selectProgramme = "//input[@name='POP_UDEF.POP.MENSYS.2-1']"
            const searchTxt = this.westlondonDto.searchProgramme.programme;
            await this.browser.$$(selectProgramme)[0].setValue(searchTxt)
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);


            await this.browser.$$("//div[@id='dmu_results_div']//a")[0].click();

        }

        // select Year of Entry
        if (this.westlondonDto.searchProgramme.entryYear) {
            await this.browser.$$(`//select[@name='POP_UDEF.POP.MENSYS.3-1']`)[0].selectByAttribute('value', this.westlondonDto.searchProgramme.entryYear)
        }
        //click on search button
        const btnSearch = await this.browser.$$("//input[@name='BP103.DUMMY_B.MENSYS.1']")[0];
        await this.browser.$(btnSearch).click();

        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            this.westLondonResponseData.searchCourseStatus = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    //start a new application button Click
    async startButtonClick() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        // start a new application button Click

        const btnApplication = await this.browser.$$("//table//tbody//tr//td//a")[0];
        await this.browser.execute(async (el: any) => {
            await el.removeAttribute('target');
        }, btnApplication);
        await this.browser.$(btnApplication).click();

        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            this.westLondonResponseData.searchCourseStatus = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    //Create New User
    async createUser() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);

        //add title
        if (this.westlondonDto.userDetails.title) {
            const selectTitle = await this.browser.$$("//select[@name='TITLE.IPU.SRS.1']")[0]
            await selectTitle.selectByVisibleText(this.westlondonDto.userDetails.title);
        }

        //add first name
        if (this.westlondonDto.userDetails.firstName) {
            const inputFirstName = "//input[@name='IPU_FNM1.IPU.SRS.1']";
            // await this.waitForDisplayed(inputFirstName);
            const inputFirstNameTxt = this.westlondonDto.userDetails.firstName;
            await this.browser.$$(inputFirstName)[0].setValue(inputFirstNameTxt);
        }

        //add Family Name 
        if (this.westlondonDto.userDetails.familyName) {
            const inputFamilyName = "//input[@name='IPU_SURN.IPU.SRS.1']";
            const inputFamilyNameTxt = this.westlondonDto.userDetails.familyName;
            await this.browser.$$(inputFamilyName)[0].setValue(inputFamilyNameTxt);
        }

        //Date of Birth 
        if (this.westlondonDto.userDetails.dob) {
            const inputDob = "//input[@name='IPU_DOB.IPU.SRS.1']";
            // await this.waitForDisplayed(inputDob);
            const inputDobTxt = this.westlondonDto.userDetails.dob;
            await this.browser.$$(inputDob)[0].setValue(inputDobTxt);
        }

        //add gender
        if (this.westlondonDto.userDetails.gender) {
            const inputGender = await this.browser.$$("//select[@name='IPU_GEND.IPU.SRS.1']")[0]
            await inputGender.selectByVisibleText(this.westlondonDto.userDetails.gender);
        }

        //set Login Details

        //Email Address
        if (this.westlondonDto.loginDetails.emailId) {
            const inputEmailAddress = "//input[@name='USERCODE.IPU.SRS.1']";
            const inputEmailAddressTxt = this.westlondonDto.loginDetails.emailId;
            await this.browser.$$(inputEmailAddress)[0].setValue(inputEmailAddressTxt);
        }

        //confirm Email Address
        if (this.westlondonDto.loginDetails.confirmEmail) {
            const confirmEmail = "//input[@name='IPU_HAEM.IPU.SRS.1']";
            const confirmEmailTxt = this.westlondonDto.loginDetails.confirmEmail;
            await this.browser.$$(confirmEmail)[0].setValue(confirmEmailTxt);
        }

        //Password
        if (this.westlondonDto.loginDetails.password) {
            const password = "//input[@name='PASSWORD1.IPU.SRS.1']";
            const passwordTxt = this.westlondonDto.loginDetails.password;
            await this.browser.$$(password)[0].setValue(passwordTxt);
        }


        //Input Password
        if (this.westlondonDto.loginDetails.confirmPassword) {
            const confirmPassword = "//input[@name='PASSWORD2.IPU.SRS.1']";
            const confirmPasswordTxt = this.westlondonDto.loginDetails.confirmPassword;
            await this.browser.$$(confirmPassword)[0].setValue(confirmPasswordTxt);
        }


        // Consent Confirmation Questions

        //I consent to allowing the university to process my data in accordance with what is needed to progress my application 
        const btnCheckBox1 = await this.browser.$$("//input[@name='CCI_ACTV.CCI.MENSYS.1']")[0];
        await this.browser.$(btnCheckBox1).click();

        //I consent to allowing the university to contact my references following the submission of my application (if supplied).
        const btnCheckBox2 = await this.browser.$$("//input[@name='CCI_ACTV.CCI.MENSYS.2']")[0];
        await this.browser.$(btnCheckBox2).click();


        // create a new application
        // const btnLogin = await this.browser.$$("//input[@name='PROCEED.DUM1.SRS.1']")[0];
        // await this.browser.$(btnLogin).click();


        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status   
            this.westLondonResponseData.courseName = this.westlondonDto.courseLevel.courseName;
            this.westLondonResponseData.selectCourseStatus = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }

    }



    async setAcceptCookies() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.pause(7000);
        const btnAcceptCookies = await this.browser.$$("//button[@id='onetrust-accept-btn-handler']")[0];
        await this.waitForDisplayed(btnAcceptCookies);
        await this.browser.$(btnAcceptCookies).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status 
            this.westLondonResponseData.acceptCookies = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async createNewUserLoginDetails() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //Set Title
        const selectTitle = await this.browser.$$("//select[@name='TITLE.IPU.SRS.1']")[0]
        await this.waitForDisplayed(selectTitle);
        await selectTitle.selectByVisibleText(this.westlondonDto.userDetails.title);
        //Set Forename
        const setForeName = await this.browser.$$("//input[@id='IPU_FNM1.IPU.SRS']")[0]
        await this.waitForDisplayed(setForeName);
        await setForeName.setValue(this.westlondonDto.userDetails.foreName);
        //Set Surename
        const setSurName = await this.browser.$$("//input[@id='IPU_SURN.IPU.SRS']")[0]
        await this.waitForDisplayed(setSurName);
        await setSurName.setValue(this.westlondonDto.userDetails.surName);
        //Set dob
        const studentDob = await this.browser.$$("//input[@id='IPU_DOB.IPU.SRS']")[0]
        await this.waitForDisplayed(studentDob);
        var dateOfBirth = moment(this.westlondonDto.userDetails.dob, "DD-MM-YYYY").format("DD/MM/YYYY");
        await this.browser.$(studentDob).setValue(dateOfBirth);
        //Set Email 
        const loginEmail = await this.browser.$$("//input[@id='USERCODE.IPU.SRS']")[0]
        await this.waitForDisplayed(loginEmail);
        await this.browser.$(loginEmail).setValue(this.westlondonDto.userDetails.loginEmail);
        //Set Confirm Email
        const loginConfirmEmail = await this.browser.$$("//input[@id='IPU_HAEM.IPU.SRS']")[0]
        await this.waitForDisplayed(loginConfirmEmail);
        await this.browser.$(loginConfirmEmail).setValue(this.westlondonDto.userDetails.loginEmail);
        //Set Password
        const loginPassword = await this.browser.$$("//input[@id='PASSWORD1.IPU.SRS']")[0]
        await this.waitForDisplayed(loginPassword);
        await this.browser.$(loginPassword).setValue(this.westlondonDto.userDetails.loginPassword);
        //Set Confirm Password
        const loginConfirmPassword = await this.browser.$$("//input[@id='PASSWORD2.IPU.SRS']")[0]
        await this.waitForDisplayed(loginConfirmPassword);
        await this.browser.$(loginConfirmPassword).setValue(this.westlondonDto.userDetails.loginPassword);
        //Click On create user
        const btnCreateUser = await this.browser.$$("//input[@name='PROCEED.DUM1.SRS.1']")[0];
        await this.browser.$(btnCreateUser).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);


        if (this.errorMsg) {
            this.westLondonResponseData.setUserCredential = "Failed";
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setUserCredential = "Success";
            this.westLondonResponseData.setUserEmail = this.westlondonDto.userDetails.loginEmail;
            this.westLondonResponseData.setUserPassword = this.westlondonDto.userDetails.loginPassword;
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async ClickOnStartApplication() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        const btnStartApplication = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[0];
        await this.browser.$(btnStartApplication).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);



        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setStartApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setPersonalInformation() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        const getPersonalStatementImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[0]
        const labelValue = await getPersonalStatementImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            //Set Gender
            const selectGender = await this.browser.$$("//select[@name='IPR_GEND']")[0]
            await this.waitForDisplayed(selectGender);
            await selectGender.selectByVisibleText(this.westlondonDto.userDetails.gender);
            //Set Country of birth
            const selectCountryOfBirth = await this.browser.$$("//select[@name='IPQ_OA_COB']")[0]
            await this.waitForDisplayed(selectCountryOfBirth);
            await selectCountryOfBirth.selectByVisibleText(this.westlondonDto.residenceAndNationality.countryOfBirth);
            //Set Nationality 
            const selectNationality = await this.browser.$$("//select[@name='IPQ_OA_NAT']")[0]
            await this.waitForDisplayed(selectNationality);
            await selectNationality.selectByVisibleText(this.westlondonDto.residenceAndNationality.nationality);
            //Set Country of residence 
            const selectCountryOfResidence = await this.browser.$$("//select[@name='IPQ_OA_COD']")[0]
            await this.waitForDisplayed(selectCountryOfResidence);
            await selectCountryOfResidence.selectByVisibleText(this.westlondonDto.residenceAndNationality.countryOfResidence);
            //Set Disability
            const selectDisability = await this.browser.$$("//select[@name='IPQ_OA_DISAB']")[0]
            await this.waitForDisplayed(selectDisability);
            await selectDisability.selectByVisibleText(this.westlondonDto.otherInformation.disability);
            //Set Ethnicity
            const selectEthnicity = await this.browser.$$("//select[@name='IPQ_OA_ETH']")[0]
            await this.waitForDisplayed(selectEthnicity);
            await selectEthnicity.selectByVisibleText(this.westlondonDto.otherInformation.ethnicity);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();

            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setPersonalApplication = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setPersonalApplication = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setContactDetails() {
        const getContactDetailsImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[1]
        const labelValue = await getContactDetailsImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnContactDetails = await this.browser.$$("//div[@id='TABS']//ul/li//a")[2]
            await this.browser.$(btnContactDetails).click();
            await this.browser.pause(7000);
            //Set Country
            const selectCountry = await this.browser.$$("//select[@name='IPR_CODC']")[0]
            await this.waitForDisplayed(selectCountry);
            await selectCountry.selectByVisibleText(this.westlondonDto.contactDetails.country);
            //Set Post Code
            const postCode = await this.browser.$$("//input[@name='IPR_HAPC']")[0]
            await this.waitForDisplayed(postCode);
            await this.browser.$(postCode).setValue(this.westlondonDto.contactDetails.postcode);
            //Set Address Line 1
            const addressLine1 = await this.browser.$$("//input[@name='IPR_HAD1']")[0]
            await this.waitForDisplayed(addressLine1);
            await this.browser.$(addressLine1).setValue(this.westlondonDto.contactDetails.AddressLine1);
            //Set Address Line 2
            if (this.westlondonDto.contactDetails.AddressLine2) {
                const addressLine2 = await this.browser.$$("//input[@name='IPR_HAD2']")[0]
                await this.waitForDisplayed(addressLine2);
                await this.browser.$(addressLine2).setValue(this.westlondonDto.contactDetails.AddressLine2);
            }
            //Set Town
            const setTown = await this.browser.$$("//input[@name='IPR_HAD3']")[0]
            await this.waitForDisplayed(setTown);
            await this.browser.$(setTown).setValue(this.westlondonDto.contactDetails.town);
            //Set Telephone
            const SetTelephone = await this.browser.$$("//input[@name='IPR_HTEL']")[0]
            await this.waitForDisplayed(SetTelephone);
            await this.browser.$(SetTelephone).setValue(this.westlondonDto.contactDetails.telephone);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setContactDetails = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setContactDetails = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setAgencyDetails() {
        const getAgencyDetailsImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[2]
        const labelValue = await getAgencyDetailsImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnAgencyDetails = await this.browser.$$("//div[@id='TABS']//ul/li//a")[3]
            await this.browser.$(btnAgencyDetails).click();
            await this.browser.pause(7000);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setAgencyDetails = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setAgencyDetails = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }
    async setQualification() {
        const getQualificationDetailsImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[4]
        const labelValue = await getQualificationDetailsImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnQualificationDetails = await this.browser.$$("//div[@id='TABS']//ul/li//a")[5]
            await this.browser.$(btnQualificationDetails).click();
            await this.browser.pause(7000);
            //Set Instituion 
            const selectInstituion = await this.browser.$$("//input[@name='IPQ_OA_QUINS1']")[0]
            await this.waitForDisplayed(selectInstituion);
            await this.browser.$(selectInstituion).setValue(this.westlondonDto.qualificaton.Institution.trim());
            //Set Qualification
            const selectQualification = await this.browser.$$("//select[@name='IPQ_OA_QEQEC1']")[0]
            await this.waitForDisplayed(selectQualification);
            await selectQualification.selectByVisibleText(this.westlondonDto.qualificaton.qualification);
            //Set Qualification Name
            const selectQualificationName = await this.browser.$$("//input[@name='IPQ_OA_QEQEN1']")[0]
            await this.waitForDisplayed(selectQualificationName);
            await this.browser.$(selectQualificationName).setValue(this.westlondonDto.qualificaton.qualificationName.trim());
            //Set Subject
            const selectSubject = await this.browser.$$("//select[@name='IPQ_OA_QESUC1']")[0]
            await this.waitForDisplayed(selectSubject);
            await selectSubject.selectByVisibleText(this.westlondonDto.qualificaton.subject);
            //Set Subject Name
            const selectSubjectName = await this.browser.$$("//input[@name='IPQ_OA_QESUN1']")[0]
            await this.waitForDisplayed(selectSubjectName);
            await this.browser.$(selectSubjectName).setValue(this.westlondonDto.qualificaton.subjectName.trim());
            if (this.westlondonDto.qualificaton.completed == "Yes") {
                //Set Completed
                const selectCompleted = await this.browser.$$("//select[@name='IPQ_OA_QCOM1']")[0]
                await this.waitForDisplayed(selectCompleted);
                await selectCompleted.selectByVisibleText(this.westlondonDto.qualificaton.completed);
                //Set Grade
                const selectGrade = await this.browser.$$("//select[@name='IPQ_OA_QGRD1']")[0]
                await this.waitForDisplayed(selectGrade);
                await selectGrade.selectByVisibleText(this.westlondonDto.qualificaton.grade);
                //Set Grade Value
                const selectGradeValue = await this.browser.$$("//input[@name='IPQ_OA_QGRDN1']")[0]
                await this.waitForDisplayed(selectGradeValue);
                await this.browser.$(selectGradeValue).setValue(this.westlondonDto.qualificaton.gradeValue);
                //Set Completion Date
                const selectCompletionDate = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_DAY']")[0]
                await this.waitForDisplayed(selectCompletionDate);
                await selectCompletionDate.selectByVisibleText(this.westlondonDto.qualificaton.completedDate);
                //Set Completion Month
                const selectCompletionMonth = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_MONTH']")[0]
                await this.waitForDisplayed(selectCompletionMonth);
                await selectCompletionMonth.selectByVisibleText(this.westlondonDto.qualificaton.completedMonth);
                //Set Completion Year
                const selectCompletionYear = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_YEAR']")[0]
                await this.waitForDisplayed(selectCompletionYear);
                await selectCompletionYear.selectByVisibleText(this.westlondonDto.qualificaton.completedYear);
                if (this.westlondonDto.qualificaton.certificate) {
                    //upload your certificate button
                    const btnUploadCertificate = await this.browser.$$("//div//button[@type='button']")[0]
                    await this.browser.$(btnUploadCertificate).click();
                    //Upload certificate
                    const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.qualificaton.certificate, this.westlondonDto.cams_id);
                    const remoteFilePath = await this.browser.uploadFile(localFilePath);
                    const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                    await this.browser.$$(fileQualification)[20].addValue(remoteFilePath);
                    await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                    //click on close button
                    const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                    await this.browser.$(btnCloseButton).click();

                }
            } else if (this.westlondonDto.qualificaton.completed == "No") {
                //Set Completion Date
                const selectCompletionDate = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_DAY']")[0]
                await this.waitForDisplayed(selectCompletionDate);
                await selectCompletionDate.selectByVisibleText(this.westlondonDto.qualificaton.completedDate);
                //Set Completion Month
                const selectCompletionMonth = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_MONTH']")[0]
                await this.waitForDisplayed(selectCompletionMonth);
                await selectCompletionMonth.selectByVisibleText(this.westlondonDto.qualificaton.completedMonth);
                //Set Completion Year
                const selectCompletionYear = await this.browser.$$("//select[@id='IPQ_OA_QENDD1_YEAR']")[0]
                await this.waitForDisplayed(selectCompletionYear);
                await selectCompletionYear.selectByVisibleText(this.westlondonDto.qualificaton.completedYear);
            }
            if (this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification === 'No') {
                //Set English Language Test
                const selectEnglishCompletionTest = await this.browser.$$("//select[@id='IPQ_OA_ENGLANGT']")[0]
                await this.waitForDisplayed(selectEnglishCompletionTest);
                await selectEnglishCompletionTest.selectByVisibleText(this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification);
            } else if (this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification === 'Yes' && this.westlondonDto.englishLanguageQualification.qualificationType === 'IELTS') {
                //Set English Language Test Yes
                const selectEnglishCompletionTest = await this.browser.$$("//select[@id='IPQ_OA_ENGLANGT']")[0]
                await this.waitForDisplayed(selectEnglishCompletionTest);
                await selectEnglishCompletionTest.selectByVisibleText(this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification);

                //Set English Language Test Ielts
                const selectEnglishTestType = await this.browser.$$("//select[@id='IPQ_OA_ENGTYPE']")[0]
                await this.waitForDisplayed(selectEnglishTestType);
                await selectEnglishTestType.selectByVisibleText(this.westlondonDto.englishLanguageQualification.qualificationType);

                //Set Test Report Form (TRF) number
                const setTRFNo = await this.browser.$$("//input[@id='IPQ_OA_IELTSNUM']")[0]
                await this.waitForDisplayed(setTRFNo);
                await this.browser.$(setTRFNo).setValue(this.westlondonDto.englishLanguageQualification.TTNumber);
                //Set Test Date
                const setTestDate = await this.browser.$$("//select[@id='IPQ_OA_IELTSDATE_DAY']")[0]
                await this.waitForDisplayed(setTestDate);
                await setTestDate.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testDate);
                //Set Test Month
                const setTestMonth = await this.browser.$$("//select[@id='IPQ_OA_IELTSDATE_MONTH']")[0]
                await this.waitForDisplayed(setTestMonth);
                await setTestMonth.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testMonth);
                //Set Test Year
                const setTestYear = await this.browser.$$("//select[@id='IPQ_OA_IELTSDATE_YEAR']")[0]
                await this.waitForDisplayed(setTestYear);
                await setTestYear.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testYear);
                //Set Listening Score *
                const setListening = await this.browser.$$("//select[@id='IPQ_OA_IELTSLIST']")[0]
                await this.waitForDisplayed(setListening);
                await setListening.selectByVisibleText(this.westlondonDto.englishLanguageQualification.listenScore);
                //Set Writing Score *
                const setWriting = await this.browser.$$("//select[@id='IPQ_OA_IELTSWRIT']")[0]
                await this.waitForDisplayed(setWriting);
                await setWriting.selectByVisibleText(this.westlondonDto.englishLanguageQualification.writingScore);
                //Set Reading Score *
                const setReading = await this.browser.$$("//select[@id='IPQ_OA_IELTSREAD']")[0]
                await this.waitForDisplayed(setReading);
                await setReading.selectByVisibleText(this.westlondonDto.englishLanguageQualification.readingScore);
                //Set Speaking Score *
                const setSpeaking = await this.browser.$$("//select[@id='IPQ_OA_IELTSSPEA']")[0]
                await this.waitForDisplayed(setSpeaking);
                await setSpeaking.selectByVisibleText(this.westlondonDto.englishLanguageQualification.speakingScore);
                //Set Total Score *
                const setTotalScore = await this.browser.$$("//select[@id='IPQ_OA_IELTSTOT']")[0]
                await this.waitForDisplayed(setTotalScore);
                await setTotalScore.selectByVisibleText(this.westlondonDto.englishLanguageQualification.totalScore);
                //upload your IELTS FILE
                const btnUploadIelts = await this.browser.$$("//div//button[@type='button']")[20]
                await this.browser.$(btnUploadIelts).click();
                //Upload IELTS
                const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.englishLanguageQualification.fileEnglishSupport, this.westlondonDto.cams_id);
                const remoteFilePath = await this.browser.uploadFile(localFilePath);
                const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                await this.browser.$$(fileQualification)[20].addValue(remoteFilePath);
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                //click on close button
                const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                await this.browser.$(btnCloseButton).click();
            } else if (this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification === 'Yes' && this.westlondonDto.englishLanguageQualification.qualificationType === 'Pearson Test of English') {
                //Set English Language Test Yes
                const selectEnglishCompletionTest = await this.browser.$$("//select[@id='IPQ_OA_ENGLANGT']")[0]
                await this.waitForDisplayed(selectEnglishCompletionTest);
                await selectEnglishCompletionTest.selectByVisibleText(this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification);

                //Set English Language Test PTE
                const selectEnglishTestType = await this.browser.$$("//select[@id='IPQ_OA_ENGTYPE']")[0]
                await this.waitForDisplayed(selectEnglishTestType);
                await selectEnglishTestType.selectByVisibleText(this.westlondonDto.englishLanguageQualification.qualificationType);

                //Set Test number
                const setTestNo = await this.browser.$$("//input[@id='IPQ_OA_PTENUM']")[0]
                await this.waitForDisplayed(setTestNo);
                await this.browser.$(setTestNo).setValue(this.westlondonDto.englishLanguageQualification.TTNumber);
                //Set Test Date
                const setTestDate = await this.browser.$$("//select[@id='IPQ_OA_PTEDATE_DAY']")[0]
                await this.waitForDisplayed(setTestDate);
                await setTestDate.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testDate);
                //Set Test Month
                const setTestMonth = await this.browser.$$("//select[@id='IPQ_OA_PTEDATE_MONTH']")[0]
                await this.waitForDisplayed(setTestMonth);
                await setTestMonth.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testMonth);
                //Set Test Year
                const setTestYear = await this.browser.$$("//select[@id='IPQ_OA_PTEDATE_YEAR']")[0]
                await this.waitForDisplayed(setTestYear);
                await setTestYear.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testYear);
                //Set Listening Score *
                const setListening = await this.browser.$$("//select[@id='IPQ_OA_PTELIST']")[0]
                await this.waitForDisplayed(setListening);
                await setListening.selectByVisibleText(this.westlondonDto.englishLanguageQualification.listenScore);
                //Set Writing Score *
                const setWriting = await this.browser.$$("//select[@id='IPQ_OA_PTEWRIT']")[0]
                await this.waitForDisplayed(setWriting);
                await setWriting.selectByVisibleText(this.westlondonDto.englishLanguageQualification.writingScore);
                //Set Reading Score *
                const setReading = await this.browser.$$("//select[@id='IPQ_OA_PTEREAD']")[0]
                await this.waitForDisplayed(setReading);
                await setReading.selectByVisibleText(this.westlondonDto.englishLanguageQualification.readingScore);
                //Set Speaking Score *
                const setSpeaking = await this.browser.$$("//select[@id='IPQ_OA_PTESPEA']")[0]
                await this.waitForDisplayed(setSpeaking);
                await setSpeaking.selectByVisibleText(this.westlondonDto.englishLanguageQualification.speakingScore);
                //Set Overall Score *
                const setTotalScore = await this.browser.$$("//select[@id='IPQ_OA_PTESCORE']")[0]
                await this.waitForDisplayed(setTotalScore);
                await setTotalScore.selectByVisibleText(this.westlondonDto.englishLanguageQualification.totalScore);
                //upload your IELTS FILE
                const btnUploadIelts = await this.browser.$$("//div//button[@type='button']")[20]
                await this.browser.$(btnUploadIelts).click();
                //Upload PTEFile
                const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.englishLanguageQualification.fileEnglishSupport, this.westlondonDto.cams_id);
                const remoteFilePath = await this.browser.uploadFile(localFilePath);
                const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                await this.browser.$$(fileQualification)[20].addValue(remoteFilePath);
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                //click on close button
                const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                await this.browser.$(btnCloseButton).click();
            } else if (this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification === 'Yes' && this.westlondonDto.englishLanguageQualification.qualificationType === 'TOEFL iBT') {
                //Set English Language Test Yes
                const selectEnglishCompletionTest = await this.browser.$$("//select[@id='IPQ_OA_ENGLANGT']")[0]
                await this.waitForDisplayed(selectEnglishCompletionTest);
                await selectEnglishCompletionTest.selectByVisibleText(this.westlondonDto.englishLanguageQualification.isEnglishLanguageQualification);

                //Set English Language Test TOEFL
                const selectEnglishTestType = await this.browser.$$("//select[@id='IPQ_OA_ENGTYPE']")[0]
                await this.waitForDisplayed(selectEnglishTestType);
                await selectEnglishTestType.selectByVisibleText(this.westlondonDto.englishLanguageQualification.qualificationType);

                //Set Registration number *
                const setTestNo = await this.browser.$$("//input[@id='IPQ_OA_TOEFLNUM']")[0]
                await this.waitForDisplayed(setTestNo);
                await this.browser.$(setTestNo).setValue(this.westlondonDto.englishLanguageQualification.TTNumber);
                //Set Test Date
                const setTestDate = await this.browser.$$("//select[@id='IPQ_OA_TOEFLDAT_DAY']")[0]
                await this.waitForDisplayed(setTestDate);
                await setTestDate.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testDate);
                //Set Test Month
                const setTestMonth = await this.browser.$$("//select[@id='IPQ_OA_TOEFLDAT_MONTH']")[0]
                await this.waitForDisplayed(setTestMonth);
                await setTestMonth.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testMonth);
                //Set Test Year
                const setTestYear = await this.browser.$$("//select[@id='IPQ_OA_TOEFLDAT_YEAR']")[0]
                await this.waitForDisplayed(setTestYear);
                await setTestYear.selectByVisibleText(this.westlondonDto.englishLanguageQualification.testYear);
                //Set Listening Score *
                const setListening = await this.browser.$$("//select[@id='IPQ_OA_TOEFLLIST']")[0]
                await this.waitForDisplayed(setListening);
                await setListening.selectByVisibleText(this.westlondonDto.englishLanguageQualification.listenScore);
                //Set Writing Score *
                const setWriting = await this.browser.$$("//select[@id='IPQ_OA_TOEFLWRIT']")[0]
                await this.waitForDisplayed(setWriting);
                await setWriting.selectByVisibleText(this.westlondonDto.englishLanguageQualification.writingScore);
                //Set Reading Score *
                const setReading = await this.browser.$$("//select[@id='IPQ_OA_TOEFLREAD']")[0]
                await this.waitForDisplayed(setReading);
                await setReading.selectByVisibleText(this.westlondonDto.englishLanguageQualification.readingScore);
                //Set Speaking Score *
                const setSpeaking = await this.browser.$$("//select[@id='IPQ_OA_TOEFLSPEA']")[0]
                await this.waitForDisplayed(setSpeaking);
                await setSpeaking.selectByVisibleText(this.westlondonDto.englishLanguageQualification.speakingScore);
                //Set Overall Score *
                const setTotalScore = await this.browser.$$("//select[@id='IPQ_OA_TOEFLTOT']")[0]
                await this.waitForDisplayed(setTotalScore);
                await setTotalScore.selectByVisibleText(this.westlondonDto.englishLanguageQualification.totalScore);
                //upload your IELTS FILE
                const btnUploadIelts = await this.browser.$$("//div//button[@type='button']")[20]
                await this.browser.$(btnUploadIelts).click();
                //Upload PTEFile
                const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.englishLanguageQualification.fileEnglishSupport, this.westlondonDto.cams_id);
                const remoteFilePath = await this.browser.uploadFile(localFilePath);
                const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                await this.browser.$$(fileQualification)[20].addValue(remoteFilePath);
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                //click on close button
                const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                await this.browser.$(btnCloseButton).click();
            }
            await this.browser.pause(5000);
            //click save 
            const btnSave = await this.browser.$$("//div[@id='mainbuttons']//input[@id='but_save']")[0]
            await this.browser.$(btnSave).click();
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setQualification = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setQualification = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setEmploymentWorkExperience() {
        if (this.westlondonDto.employmentWorkExperience.isEmploymentWorkExperience) {
            const getEmpExImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[5]
            const labelValue = await getEmpExImg.getAttribute("src");
            if (labelValue.trim() !== '../images/app/tick.png') {
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                const btnWorkExpDetails = await this.browser.$$("//div[@id='TABS']//ul/li//a")[6]
                await this.browser.$(btnWorkExpDetails).click();
                await this.browser.pause(7000);
                //Set Work Experience
                const selectWorkExperience = await this.browser.$$("//select[@id='IPQ_OA_WORK']")[0]
                await this.waitForDisplayed(selectWorkExperience);
                await selectWorkExperience.selectByVisibleText(this.westlondonDto.employmentWorkExperience.employmentWorkExperience);
                //click save and continue
                const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
                await this.browser.$(btnSaveAndContinue).click();
                if (this.errorMsg) {
                    return {
                        "statusCode": HttpStatus.BAD_REQUEST,
                        "message": this.errorMsg,
                        "data": this.westLondonResponseData
                    }
                } else {
                    // mention section status 
                    this.westLondonResponseData.setWorkExperince = "Success";
                    return {
                        "statusCode": HttpStatus.OK,
                        "message": "Application partially processed.",
                        "data": this.westLondonResponseData
                    }
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setWorkExperince = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setWorkExperince = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setPersonalStatement() {
        const getPersonalStatementImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[6]
        const labelValue = await getPersonalStatementImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnPersonalStatement = await this.browser.$$("//div[@id='TABS']//ul/li//a")[7]
            await this.browser.$(btnPersonalStatement).click();
            await this.browser.pause(7000);
            //Set Personal Statement
            const selectWorkExperience = await this.browser.$$("//select[@id='IPQ_OA_PS_NEEDED']")[0]
            await this.waitForDisplayed(selectWorkExperience);
            await selectWorkExperience.selectByVisibleText(this.westlondonDto.personalStatement.setPersonalStatement);

            if (this.westlondonDto.personalStatement.sopFile) {
                //click on upload file button
                const btnUploadFileSOP = await this.browser.$$("//div//button[@type='button']")[0]
                await this.browser.$(btnUploadFileSOP).click();
                //Upload SOP
                const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.personalStatement.sopFile, this.westlondonDto.cams_id);
                const remoteFilePath = await this.browser.uploadFile(localFilePath);
                const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                await this.browser.$$(fileQualification)[0].addValue(remoteFilePath);
                //click on upload  button
                const btnUploadSOP = await this.browser.$$("//div//a[@role='button']")[0]
                await this.browser.$(btnUploadSOP).click();

                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                //click on close button
                const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                await this.browser.$(btnCloseButton).click();
                await this.browser.pause(5000);
            }
            //click save 
            const btnSave = await this.browser.$$("//div[@id='mainbuttons']//input[@id='but_save']")[0]
            await this.browser.$(btnSave).click();
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setPersonalStatement = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setPersonalStatement = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async rightToStudy() {
        if (this.westlondonDto.rightToStudy.isVisaRequire === 'Yes' && this.westlondonDto.rightToStudy.currentPassport === 'Yes') {
            const getRightToStudyImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[8]
            const labelValue = await getRightToStudyImg.getAttribute("src");
            if (labelValue.trim() !== '../images/app/tick.png') {
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                const btnRightToStudy = await this.browser.$$("//div[@id='TABS']//ul/li//a")[9]
                await this.browser.$(btnRightToStudy).click();
                await this.browser.pause(7000);
                //Set Do you require a visa to study in the UK? *
                const selectisVisaRequire = await this.browser.$$("//select[@id='IPQ_OA_VISA']")[0]
                await this.waitForDisplayed(selectisVisaRequire);
                await selectisVisaRequire.selectByVisibleText(this.westlondonDto.rightToStudy.isVisaRequire);
                //Set Do you have a current passport? *
                const ishavingPassport = await this.browser.$$("//select[@id='IPQ_OA_PPT']")[0]
                await this.waitForDisplayed(ishavingPassport);
                await ishavingPassport.selectByVisibleText(this.westlondonDto.rightToStudy.currentPassport);
                //Set Passport number *
                const setPassportNumber = await this.browser.$$("//input[@id='IPQ_OA_PPTNUM']")[0]
                await this.waitForDisplayed(setPassportNumber);
                await this.browser.$(setPassportNumber).setValue(this.westlondonDto.rightToStudy.passportNumber);
                //Set Passport issue date *
                const setPassportIssueDate = await this.browser.$$("//select[@id='IPQ_OA_PPTISSD_DAY']")[0]
                await this.waitForDisplayed(setPassportIssueDate);
                await setPassportIssueDate.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfIssueDate);
                //Set Passport issue month *
                const setPassportIssueMonth = await this.browser.$$("//select[@id='IPQ_OA_PPTISSD_MONTH']")[0]
                await this.waitForDisplayed(setPassportIssueMonth);
                await setPassportIssueMonth.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfIssueMonth);
                //Set Passport issue year *
                const setPassportIssueYear = await this.browser.$$("//select[@id='IPQ_OA_PPTISSD_YEAR']")[0]
                await this.waitForDisplayed(setPassportIssueYear);
                await setPassportIssueYear.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfIssueYear);

                //Set Passport expiry date *
                const setPassportExpiryDate = await this.browser.$$("//select[@id='IPQ_OA_PPTEXPD_DAY']")[0]
                await this.waitForDisplayed(setPassportExpiryDate);
                await setPassportExpiryDate.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfExpiryDate);
                //Set Passport expiry month *
                const setPassportExpiryMonth = await this.browser.$$("//select[@id='IPQ_OA_PPTEXPD_MONTH']")[0]
                await this.waitForDisplayed(setPassportExpiryMonth);
                await setPassportExpiryMonth.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfExpiryMonth);
                //Set Passport expiry year *
                const setPassportExpiryYear = await this.browser.$$("//select[@id='IPQ_OA_PPTEXPD_YEAR']")[0]
                await this.waitForDisplayed(setPassportExpiryYear);
                await setPassportExpiryYear.selectByVisibleText(this.westlondonDto.rightToStudy.DateOfExpiryYear);
                //Set Passport country *
                const setPassportCountry = await this.browser.$$("//select[@id='IPQ_OA_PPTCTY']")[0]
                await this.waitForDisplayed(setPassportCountry);
                await setPassportCountry.selectByVisibleText(this.westlondonDto.rightToStudy.passportCountry);
                if (this.westlondonDto.rightToStudy.passportFile) {
                    //Please Please upload the details page of your current passport
                    const btnUploadPassport = await this.browser.$$("//div//button[@type='button']")[0]
                    await this.browser.$(btnUploadPassport).click();
                    await this.browser.pause(6000);
                    //Upload SOP
                    const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.rightToStudy.passportFile, this.westlondonDto.cams_id);
                    const remoteFilePath = await this.browser.uploadFile(localFilePath);
                    const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                    await this.browser.$$(fileQualification)[10].addValue(remoteFilePath);
                    await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                    //click on close button
                    const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                    await this.browser.$(btnCloseButton).click();
                    await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                }

                //Set Have you had any UK visas issued against this passport? *
                const selectUKvisa = await this.browser.$$("//select[@name='IPQ_OA_PPT_VIS']")[0]
                await this.waitForDisplayed(selectUKvisa);
                await selectUKvisa.selectByVisibleText(this.westlondonDto.rightToStudy.hadUKvisa);
                //Set Do you have any UK visas against previous passports?
                const selectHasAnyUKvisa = await this.browser.$$("//select[@name='IPQ_OA_PRV_VIS']")[0]
                await this.waitForDisplayed(selectHasAnyUKvisa);
                await selectHasAnyUKvisa.selectByVisibleText(this.westlondonDto.rightToStudy.hadUKvisaPreviousPassport);

                //Set Are you currently or have you previously studied in the UK?
                const selectPreviousStudiedInUk = await this.browser.$$("//select[@name='IPQ_OA_UKSTUD']")[0]
                await this.waitForDisplayed(selectPreviousStudiedInUk);
                await selectPreviousStudiedInUk.selectByVisibleText(this.westlondonDto.rightToStudy.currentPreviousStudied);
                //Set Have you ever been refused a visa to the UK or any other country? *
                const selectHasAnyUKvisaRefused = await this.browser.$$("//select[@name='IPQ_OA_REFUSE']")[0]
                await this.waitForDisplayed(selectHasAnyUKvisaRefused);
                await selectHasAnyUKvisaRefused.selectByVisibleText(this.westlondonDto.rightToStudy.refusedVisaUk);
                if (this.westlondonDto.rightToStudy.supportingDoc) {
                    //upload the other supporting doc
                    const btnUploadOtherSupportingDoc = await this.browser.$$("//div//button[@type='button']")[10]
                    await this.browser.$(btnUploadOtherSupportingDoc).click();
                    await this.browser.pause(5000);
                    //Upload SOP
                    const localFilePath = await this.S3StorageService.downloadFileFromS3(this.westlondonDto.rightToStudy.supportingDoc, this.westlondonDto.cams_id);
                    const remoteFilePath = await this.browser.uploadFile(localFilePath);
                    const fileQualification = "//div[@class='popup']//div//input[@type='file']";
                    await this.browser.$$(fileQualification)[10].addValue(remoteFilePath);
                    //click on upload  button
                    const btnUploadSOP = await this.browser.$$("//div//a[@role='button']")[2]
                    await this.browser.$(btnUploadSOP).click();

                    await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                    //click on close button
                    const btnCloseButton = await this.browser.$$("//div[@class='ui-dialog-buttonset']//button")[0]
                    await this.browser.$(btnCloseButton).click();
                    await this.browser.pause(5000);
                }
                //click save 
                const btnSave = await this.browser.$$("//div[@id='mainbuttons']//input[@id='but_save']")[0]
                await this.browser.$(btnSave).click();
                await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
                //click save and continue
                const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
                await this.browser.$(btnSaveAndContinue).click();
                if (this.errorMsg) {
                    return {
                        "statusCode": HttpStatus.BAD_REQUEST,
                        "message": this.errorMsg,
                        "data": this.westLondonResponseData
                    }
                } else {
                    // mention section status 
                    this.westLondonResponseData.setRightToStudy = "Success";
                    return {
                        "statusCode": HttpStatus.OK,
                        "message": "Application partially processed.",
                        "data": this.westLondonResponseData
                    }
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setRightToStudy = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        }
    }

    async setRefenrences() {
        const getReferenceImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[9]
        const labelValue = await getReferenceImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnReference = await this.browser.$$("//div[@id='TABS']//ul/li//a")[10]
            await this.browser.$(btnReference).click();
            await this.browser.pause(7000);
            if (this.westlondonDto.isHavingReferences.references == "No") {
                //Set Do you have a reference to upload? 
                const selectDoYouhaveReferences = await this.browser.$$("//select[@name='IPQ_OA_REF1']")[0]
                await this.waitForDisplayed(selectDoYouhaveReferences);
                await selectDoYouhaveReferences.selectByVisibleText(this.westlondonDto.isHavingReferences.references);
                //Set Title * 
                const selectTypeOfReferences = await this.browser.$$("//select[@name='IPQ_OA_REF1TTL']")[0]
                await this.waitForDisplayed(selectTypeOfReferences);
                await selectTypeOfReferences.selectByVisibleText(this.westlondonDto.isHavingReferences.title);
                //Set Forename * 
                const selectForename = await this.browser.$$("//input[@name='IPQ_OA_REF1FNM']")[0]
                await this.waitForDisplayed(selectForename);
                await this.browser.$(selectForename).setValue(this.westlondonDto.isHavingReferences.foreName);
                //Set Surname * 
                const selectSurname = await this.browser.$$("//input[@name='IPQ_OA_REF1SRN']")[0]
                await this.waitForDisplayed(selectSurname);
                await this.browser.$(selectSurname).setValue(this.westlondonDto.isHavingReferences.surName);
                //Set Position * 
                const selectPosition = await this.browser.$$("//input[@name='IPQ_OA_REF1POS']")[0]
                await this.waitForDisplayed(selectPosition);
                await this.browser.$(selectPosition).setValue(this.westlondonDto.isHavingReferences.position);
                //Set Institution / Company * 
                const selectInstitutionCompany = await this.browser.$$("//input[@name='IPQ_OA_REF1INS']")[0]
                await this.waitForDisplayed(selectInstitutionCompany);
                await this.browser.$(selectInstitutionCompany).setValue(this.westlondonDto.isHavingReferences.instituteCompany);
                //Set Email address *
                const selectEmailAddress = await this.browser.$$("//input[@name='IPQ_REF_EMAIL1']")[0]
                await this.waitForDisplayed(selectEmailAddress);
                await this.browser.$(selectEmailAddress).setValue(this.westlondonDto.isHavingReferences.email);
            }
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setReferences = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setReferences = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }
    async setFunding() {
        const getReferenceImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[10]
        const labelValue = await getReferenceImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnFunding = await this.browser.$$("//div[@id='TABS']//ul/li//a")[11]
            await this.browser.$(btnFunding).click();
            await this.browser.pause(7000);
            //Set Do you require a visa to study in the UK? *
            const selectFunding = await this.browser.$$("//select[@id='IPQ_OA_TFINSUP1']")[0]
            await this.waitForDisplayed(selectFunding);
            await selectFunding.selectByVisibleText(this.westlondonDto.funding);
            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            await this.browser.pause(2000);
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setFunding = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setFunding = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async checkRequiredMandatoryFields() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        const checkPersonalStatement = await this.browser.$$("//div[@id='TABS']//ul/li//a")[7]
        await this.browser.$(checkPersonalStatement).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //click save and continue
        const btnSaveAndContinue1 = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
        await this.browser.$(btnSaveAndContinue1).click();

        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        const checkRightToStudy = await this.browser.$$("//div[@id='TABS']//ul/li//a")[9]
        await this.browser.$(checkRightToStudy).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //click save and continue
        const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
        await this.browser.$(btnSaveAndContinue).click();
        await this.browser.pause(3000);
        const btnSubmission = await this.browser.$$("//div[@id='TABS']//ul/li//a")[12]
        await this.browser.$(btnSubmission).click();
        await this.browser.pause(7000);
        // const checkPersonalStatement = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[6]
        // const PersonalStatementText = await checkPersonalStatement.getText();
        // if (PersonalStatementText.trim() === 'Personal Statement') {
        //     const getPersonalStatementImg = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//img")[6]
        //     const labelValue = await getPersonalStatementImg.getAttribute("src");
        //     if (labelValue.trim() === '../images/app/cross.png') {
        //         const btnPersonalStatement = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[6]
        //         await this.browser.$(btnPersonalStatement).click();
        //         await this.browser.pause(7000);
        //         //click save and continue
        //         const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
        //         await this.browser.$(btnSaveAndContinue).click();
        //     }
        // }
        // await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // const checkRightToStudy = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[8]
        // const checkRightToStudyText = await checkRightToStudy.getText();
        // if (checkRightToStudyText.trim() === 'Right to Study') {
        //     const getRightToStudyImg = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//img")[8]
        //     const labelValueImg = await getRightToStudyImg.getAttribute("src");
        //     if (labelValueImg.trim() === '../images/app/cross.png') {
        //         const btnRightToStudy = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[8]
        //         await this.browser.$(btnRightToStudy).click();
        //         await this.browser.pause(7000);
        //         //click save and continue
        //         const btnSaveAndContinue = await this.browser.$$("//input[@id='but_save_and_cont']")[0]
        //         await this.browser.$(btnSaveAndContinue).click();
        //     }
        // }
        // await this.browser.pause(3000);
        // const btnSubmission = await this.browser.$$("//div[@id='TAB-MAIN-AS']//div//ul/li//a")[11]
        // await this.browser.$(btnSubmission).click();
        // await this.browser.pause(7000);
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status 
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async setSubmission() {
        const getSubmissionImg = await this.browser.$$("//div[@id='TABS']//ul[@id='TABS-UL']/li//img")[11]
        const labelValue = await getSubmissionImg.getAttribute("src");
        if (labelValue.trim() !== '../images/app/tick.png') {
            await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
            const btnSubmission = await this.browser.$$("//div[@id='TABS']//ul/li//a")[12]
            await this.browser.$(btnSubmission).click();
            await this.browser.pause(7000);
            //Set Terms and Conditions *
            const setTermsAndCondition = await this.browser.$$("//select[@id='IPQ_OA_TANDC']")[0]
            await this.waitForDisplayed(setTermsAndCondition);
            await setTermsAndCondition.selectByVisibleText(this.westlondonDto.submission.termsAndConditions);
            //Set Fair Processing Notice *
            const setFairProcessingNotice = await this.browser.$$("//select[@id='IPQ_OA_FAIR']")[0]
            await this.waitForDisplayed(setFairProcessingNotice);
            await setFairProcessingNotice.selectByVisibleText(this.westlondonDto.submission.fairProcessingNotice);
            //click I have read, understood and agree to the above statement
            const clickStatement = await this.browser.$$("//div//label[@for='IPQ_OA_AGREE']")[0];
            await this.waitForDisplayed(clickStatement);
            await this.browser.$(clickStatement).click();

            //click save and continue
            const btnSaveAndContinue = await this.browser.$$("//input[@id='but_fake_submit']")[0]
            await this.browser.$(btnSaveAndContinue).click();
            await this.browser.pause(7000);
            if (this.errorMsg) {
                return {
                    "statusCode": HttpStatus.BAD_REQUEST,
                    "message": this.errorMsg,
                    "data": this.westLondonResponseData
                }
            } else {
                // mention section status 
                this.westLondonResponseData.setSubmission = "Success";
                return {
                    "statusCode": HttpStatus.OK,
                    "message": "Application partially processed.",
                    "data": this.westLondonResponseData
                }
            }
        } else {
            // mention section status 
            this.westLondonResponseData.setSubmission = "Success";
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }
    async customLogOut() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const clickOnLogOut = await this.browser.$$("//div//div[@id='IPPPageTabs']//a")[0]
        await this.waitForDisplayed(clickOnLogOut);
        await this.browser.$(clickOnLogOut).click();
    }
    async setLogOutAndLogin() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const clickOnLogOut = await this.browser.$$("//div//div[@id='IPPPageTabs']//a")[0]
        await this.waitForDisplayed(clickOnLogOut);
        await this.browser.$(clickOnLogOut).click();
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.navigateTo(process.env.westLONDON_LOGIN_URL);
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const loginPageTitle = await this.browser.$$("//h2[@class='sv-panel-title']")[0];
        await this.waitForDisplayed(loginPageTitle);
        // username
        const txtUsername = await this.browser.$("//input[@id='MUA_CODE.DUMMY.MENSYS']");
        await this.waitForDisplayed(txtUsername);
        await txtUsername.setValue(process.env.westLONDON_LOGIN_ID);

        // password
        const txtPassword = await this.browser.$("//input[@id='PASSWORD.DUMMY.MENSYS']");
        await this.waitForDisplayed(txtPassword);
        await txtPassword.setValue(process.env.westLONDON_LOGIN_PWD);

        // login button
        const btnLogin = await this.browser.$("//input[@type='submit' and @value='Log in' and @id='siwLgnLogIn']");
        await this.waitForDisplayed(btnLogin);
        await this.browser.$(btnLogin).click();
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status  
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }




    async getFinalApplicationid() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.navigateTo(process.env.westLONDON_LOGIN_URL);
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        // wait till page loads
        const loginPageTitle = await this.browser.$$("//h2[@class='sv-panel-title']")[0];
        await this.waitForDisplayed(loginPageTitle);
        // username
        const txtUsername = await this.browser.$("//input[@id='MUA_CODE.DUMMY.MENSYS']");
        await this.waitForDisplayed(txtUsername);
        await txtUsername.setValue(this.westlondonDto.userDetails.loginEmail);

        // password
        const txtPassword = await this.browser.$("//input[@id='PASSWORD.DUMMY.MENSYS']");
        await this.waitForDisplayed(txtPassword);
        await txtPassword.setValue(this.westlondonDto.userDetails.loginPassword);

        // login button
        const btnLogin = await this.browser.$("//input[@type='submit' and @value='Log in' and @id='siwLgnLogIn']");
        await this.waitForDisplayed(btnLogin);
        await this.browser.$(btnLogin).click();

        // wait for login process to be completed
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        const pagetitle = await this.browser.getTitle();
        if (pagetitle === "Log in to the portal") {
            this.westLondonResponseData.setLoginToGetApplicationId = await this.browser.$$("//div[@class='sv-panel-heading' and strong]")[0].getText();
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": "Login Failed",
                "data": this.westLondonResponseData
            }
        }
        let pTagText = await this.browser.$$("//div//div//p")[28].getText()
        if (pTagText === 'Applicant ID') {
            this.westLondonResponseData.application_id = await this.browser.$$("//div//div//p")[29].getText()
            this.westLondonResponseData.courseName = this.westlondonDto.courseLevel.courseName;
            //click Log Out
            const btnLogOut = await this.browser.$$("//button[@id='sv-header-profile']")[0]
            await this.browser.$(btnLogOut).click();
            await this.browser.pause(7000);
            //click Log Out
            const btnLogOutAnchorBtn = await this.browser.$$("//div[@id='sitsProfileDetailsDialog']//ul//a")[0]
            await this.browser.$(btnLogOutAnchorBtn).click();
            await this.browser.pause(7000);
            this.westLondonResponseData.setLoginToGetApplicationId = 'Success'
        } else {
            //click Log Out
            const btnLogOut = await this.browser.$$("//button[@id='sv-header-profile']")[0]
            await this.browser.$(btnLogOut).click();
            await this.browser.pause(7000);
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": "Application Id not found",
                "data": this.westLondonResponseData
            }
        }
        if (this.errorMsg) {
            return {
                "statusCode": HttpStatus.BAD_REQUEST,
                "message": this.errorMsg,
                "data": this.westLondonResponseData
            }
        } else {
            // mention section status  
            return {
                "statusCode": HttpStatus.OK,
                "message": "Application partially processed.",
                "data": this.westLondonResponseData
            }
        }
    }

    async Logout() {
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        //click Log Out
        const btnLogOut = await this.browser.$$("//button[@id='sv-header-profile']")[0]
        await this.browser.$(btnLogOut).click();
        await this.browser.pause(7000);
    }
    // helper functions
    async waitForDisplayed(element: any) {
        await element.waitForDisplayed({ timeout: process.env.TIMEOUT_MS_VALUE })
    }

    async selectByVisibleText(element: any, value: string = null, elementName: string = null, suggestOptions: boolean = false) {
        this.browser.pause(2000); // TO AVOID ANY NETWORK LAG. DO NOT DELETE THIS.
        let elem = await this.browser.$(element);
        let elemOptions = await this.browser.$$(element + " /option");
        let options: any = [];
        if (elemOptions.length <= 1) {
            this.errorMsg = elementName + " drop-down field is empty.";
            return;
        } else {
            await elemOptions.forEach(async (option: any) => {
                await options.push(await option.getText());
            });

            if (options.includes(value)) {
                await elem.selectByVisibleText(value);
            } else {

                if (suggestOptions) {
                    this.errorMsg = value + " option not found in " + elementName + " field. Possible options are " + options.slice(1) + ".";
                    return;
                } else {
                    this.errorMsg = value + " option not found in " + elementName + " field.";
                    return;
                }
            }
        }
    }

    async isElementDisplayed(element: any) {
        try {
            await this.browser.$$(element)[0];
            return true;
        } catch (error) {
            return false;
        }
    }
    async returnResponse() {
        const REQUEST_CONFIG = {
            headers: {
                'Content-Type': 'text/html; charset=UTF-8',
            }
        }
        const form = new FormData();
        form.append('statusCode', this.operationStatus.statusCode);
        form.append('message', this.operationStatus.message);
        form.append('cams_id', this.westlondonDto.cams_id);
        form.append('websiteStatus', this.operationStatus.data.websiteStatus);
        form.append('loginStatus', this.operationStatus.data.loginStatus);
        form.append('submitNewApplication', this.operationStatus.data.submitNewApplication);
        form.append('searchCourseStatus', this.operationStatus.data.searchCourseStatus);
        form.append('selectCourseStatus', this.operationStatus.data.selectCourseStatus);
        form.append('setUserCredential', this.operationStatus.data.setUserCredential);
        form.append('setStartApplication', this.operationStatus.data.setStartApplication);
        form.append('setPersonalApplication', this.operationStatus.data.setPersonalApplication);
        form.append('setContactDetails', this.operationStatus.data.setContactDetails);
        form.append('setAgencyDetails', this.operationStatus.data.setAgencyDetails);
        form.append('setQualification', this.operationStatus.data.setQualification);
        form.append('setWorkExperince', this.operationStatus.data.setWorkExperince);
        form.append('setPersonalStatement', this.operationStatus.data.setPersonalStatement);
        form.append('setRightToStudy', this.operationStatus.data.setRightToStudy);
        form.append('setReferences', this.operationStatus.data.setReferences);
        form.append('setFunding', this.operationStatus.data.setFunding);
        form.append('setSubmission', this.operationStatus.data.setSubmission);
        form.append('studentEmail', this.westlondonDto.userDetails.loginEmail);
        form.append('loginEmail', this.operationStatus.data.setUserEmail);
        form.append('loginPassword', this.operationStatus.data.setUserPassword);
        if (this.operationStatus.data) {
            if (this.operationStatus.data.application_id !== 'N/A') {
                form.append('applicationId', this.operationStatus.data.application_id);
            }
            if (this.operationStatus.data.courseName !== 'N/A') {
                form.append('courseName', this.operationStatus.data.courseName);
            }
        }
        const data = await lastValueFrom(this.httpService.post(process.env.RESPONSEURL, form, REQUEST_CONFIG).pipe(
            map(resp => resp.data),
        )).catch(err => {
            this.logger.error({
                level: 'error',
                message: err.message,
                err: err
            });
            throw new HttpException('API not found.', HttpStatus.BAD_REQUEST);
        });
        console.log(data)
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        await this.browser.deleteSession();
    }

    async getAuthDetails() {
        const REQUEST_CONFIG = {
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'username': 'crizac',
                'password': 'crizac123'
            }
        }
        const currentTime = String(moment().tz('Asia/Kolkata').unix())
        const applicationDetailsURL = process.env.RESPONSEAUTHURL + "?emailId=" + process.env.westLONDON_2FA_EMAIL + '&time=' + currentTime;
        console.log('high---' + applicationDetailsURL)
        const response = await lastValueFrom(this.httpService.get(applicationDetailsURL, REQUEST_CONFIG).pipe(
            map(resp => resp.data),
        )).catch(err => {
            this.logger.error({
                level: 'error',
                message: err.message,
                err: err
            });
            console.log(err)
            throw new HttpException('Application details could not be fetched.', HttpStatus.BAD_REQUEST);
        });

        console.log('response---' + response)
        await this.browser.pause(process.env.TIMEOUT_MS_VALUE);
        return response
    }
}
