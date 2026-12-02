
import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { emailTemplate } from "../utils/emailtemplate.js";

export class EmailService {
  private transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
  });

  async sendVerificationCode(
    email: string,
    code: string,
  ) {
    try {
       this.transporter.sendMail({
        from: env.EMAIL_FROM,
        to: email,
        subject: "Verify your email address",
        text: `Your verification code is ${code}. It expires in 5 minutes.`,
        html: emailTemplate(code), // you have to make sure the function emailTemplate return string
      });

      logger.info({
        event: "email.verification_sent",
      });
    } catch (error) {
      logger.error({
        event: "email.verification_failed",
        err: error,
      });

      throw error;
    }
  }
}


