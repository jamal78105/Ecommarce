
import { createHmac, randomInt } from "node:crypto";
import { env } from "../config/env.js";
import { OtpRepository } from "../repo/otp.repository.js";
import { AppError } from "../utils/apperror.js";

export class OtpService {
  private readonly TTL_SECONDS = 300;
  private readonly COOLDOWN_SECONDS = 60;
  private readonly MAX_ATTEMPTS = 5;

  constructor(
    private otpRepository: OtpRepository,
  ) {}

  private hashCode(userId: string, code: string): string {
    return createHmac("sha256", env.OTP_HASH_SECRET)
      .update(`${userId}:${code}`)
      .digest("hex");
  }

  async generate(userId: string): Promise<string | null> {
    const code = randomInt(100000, 1000000).toString();

    const hash = this.hashCode(userId, code);

    const created = await this.otpRepository.issue(
      userId,
      hash,
      this.TTL_SECONDS,
      this.COOLDOWN_SECONDS,
    );

    return created ? code : null;
  }

  async verify(userId: string, code: string): Promise<void> {
    if (!/^\d{6}$/.test(code)) {
      throw new AppError("Invalid verification code", {
        statusCode: 400,
        code: "INVALID_OTP",
      });
    }

    const hash = this.hashCode(userId, code);

    const result = await this.otpRepository.verify(
      userId,
      hash,
      this.TTL_SECONDS,
      this.MAX_ATTEMPTS,
    );

    if (result === 1) {
      return;
    }

    if (result === -2) {
      throw new AppError("Too many verification attempts", {
        statusCode: 429,
        code: "OTP_MAX_ATTEMPTS",
      });
    }

    throw new AppError("Invalid or expired verification code", {
      statusCode: 400,
      code: "INVALID_OR_EXPIRED_OTP",
    });
  }

  async invalidate(userId: string): Promise<void> {
    await this.otpRepository.invalidate(userId);
  }

  async clear(userId: string): Promise<void> {
    await this.otpRepository.clear(userId);
  }
}


