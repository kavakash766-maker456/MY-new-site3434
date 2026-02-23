import speakeasy from 'speakeasy';
import qrcode from 'qrcode';

export function generateSecret(email: string) {
  const secret = speakeasy.generateSecret({ name: `TaskEarn Pro (${email})` });
  return secret;
}

export function verifyTOTP(secret: string, token: string) {
  return speakeasy.totp.verify({ secret, encoding: 'base32', token, window: 1 });
}

export async function toDataURL(otpauth: string) {
  return await qrcode.toDataURL(otpauth);
}
