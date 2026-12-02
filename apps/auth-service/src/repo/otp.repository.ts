
import { redisClient } from "../cache/redis-client.js";
import { AppError } from "../utils/apperror.js";
// -- verify_otp.lua
// -- ─────────────────────────────────────────────────────────────────
// -- Atomic OTP Verification Script
// -- ─────────────────────────────────────────────────────────────────
// -- KEYS[1] = Verification Key (holds the hashed OTP)
// -- KEYS[2] = Attempts Key (failed attempts counter)
// -- KEYS[3] = Cooldown Key
// --
// -- ARGV[1] = Entered Hash
// -- ARGV[2] = Max Attempts Allowed (e.g., 5)
// -- ARGV[3] = OTP TTL in seconds (to set expiration on the attempts key)
const ISSUE_OTP_SCRIPT = `
if redis.call("EXISTS", KEYS[2]) == 1 then
  return 0
end

redis.call("SET", KEYS[1], ARGV[1], "EX", ARGV[2])
redis.call("SET", KEYS[2], "1", "EX", ARGV[3])
redis.call("DEL", KEYS[3])

return 1
`;

const VERIFY_OTP_SCRIPT = `
local stored = redis.call("GET", KEYS[1])

if not stored then
  return -1
end

if stored ~= ARGV[1] then
  local attempts = redis.call("INCR", KEYS[2])

  if attempts == 1 then
    redis.call("EXPIRE", KEYS[2], tonumber(ARGV[2]))
  end

  if attempts >= tonumber(ARGV[3]) then
    redis.call("DEL", KEYS[1], KEYS[2])
    return -2
  end

  return 0
end

return 1
`;

export class OtpRepository {
  private otpKey(userId: string): string {
    return `auth:email-otp:${userId}`;
  }

  private cooldownKey(userId: string): string {
    return `auth:email-otp:cooldown:${userId}`;
  }

  private attemptsKey(userId: string): string {
    return `auth:email-otp:attempts:${userId}`;
  }

  private ensureRedisReady(): void {
    if (!redisClient.isReady) {
      throw new AppError("OTP service is temporarily unavailable", {
        statusCode: 503,
        code: "OTP_SERVICE_UNAVAILABLE",
      });
    }
  }

  async issue(
    userId: string,
    otpHash: string,
    ttlSeconds: number,
    cooldownSeconds: number,
  ): Promise<boolean> {
    this.ensureRedisReady();

    const result = await redisClient.eval(ISSUE_OTP_SCRIPT, {
      keys: [
        this.otpKey(userId),
        this.cooldownKey(userId),
        this.attemptsKey(userId),
      ],
      arguments: [
        otpHash,
        String(ttlSeconds),
        String(cooldownSeconds),
      ],
    });

    return Number(result) === 1;
  }

  async verify(
    userId: string,
    otpHash: string,
    ttlSeconds: number,
    maxAttempts: number,
  ): Promise<number> {
    this.ensureRedisReady();

    const result = await redisClient.eval(VERIFY_OTP_SCRIPT, {
      keys: [
        this.otpKey(userId),
        this.attemptsKey(userId),
      ],
      arguments: [
        otpHash,
        String(ttlSeconds),
        String(maxAttempts),
      ],
    });

    return Number(result);
  }

  async invalidate(userId: string): Promise<void> {
    this.ensureRedisReady();

    await redisClient.del([
      this.otpKey(userId),
      this.attemptsKey(userId),
    ]);
  }

  async clear(userId: string): Promise<void> {
    this.ensureRedisReady();

    await redisClient.del([
      this.otpKey(userId),
      this.attemptsKey(userId),
      this.cooldownKey(userId),
    ]);
  }
}

