import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { sendOtpEmail } from '@/lib/mailer';

const OTP_SECRET = process.env.JWT_SECRET || 'neptune-automatic-jwt-secret-key-2026';

interface OtpTokenPayload {
  email: string;
  salt: string;
  hash: string;
  purpose: 'datasheet-otp';
}

function hashOtp(email: string, otp: string, salt: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${email.toLowerCase()}:${otp}:${salt}`)
    .digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body?.action || 'send';
    const email = String(body?.email || '').trim().toLowerCase();
    const name = String(body?.name || '').trim();
    const productName = String(body?.productName || '').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (action === 'send') {
      const otp = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(12).toString('hex');
      const hash = hashOtp(email, otp, salt);

      const otpToken = jwt.sign(
        {
          email,
          salt,
          hash,
          purpose: 'datasheet-otp',
        } satisfies OtpTokenPayload,
        OTP_SECRET,
        { expiresIn: '10m' }
      );

      const sentByEmail = await sendOtpEmail(email, name, otp, productName);

      if (!sentByEmail) {
        return NextResponse.json(
          { error: 'Unable to send OTP email right now. Please check outbound email settings and try again.' },
          { status: 503 }
        );
      }

      return NextResponse.json({
        success: true,
        otpToken,
        delivery: 'email',
        message: `A 6-digit verification code has been sent to ${email}.`,
      });
    }

    if (action === 'verify') {
      const otp = String(body?.otp || '').trim();
      const otpToken = String(body?.otpToken || '').trim();

      if (!/^\d{6}$/.test(otp)) {
        return NextResponse.json(
          { error: 'Please enter the 6-digit verification code.' },
          { status: 400 }
        );
      }

      if (!otpToken) {
        return NextResponse.json(
          { error: 'Verification session expired. Please request a new OTP.' },
          { status: 400 }
        );
      }

      let decoded: OtpTokenPayload;
      try {
        decoded = jwt.verify(otpToken, OTP_SECRET) as OtpTokenPayload;
      } catch {
        return NextResponse.json(
          { error: 'OTP expired or invalid. Please click Resend OTP.' },
          { status: 400 }
        );
      }

      if (decoded.purpose !== 'datasheet-otp' || decoded.email !== email) {
        return NextResponse.json(
          { error: 'Email mismatch. Please request a new OTP.' },
          { status: 400 }
        );
      }

      const candidateHash = hashOtp(email, otp, decoded.salt);
      const a = Buffer.from(candidateHash, 'hex');
      const b = Buffer.from(decoded.hash, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json(
          { error: 'Incorrect OTP. Please check the 6-digit code and try again.' },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        verified: true,
      });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    console.error('[Datasheet OTP] Error:', err);
    return NextResponse.json(
      { error: 'Failed to process OTP request. Please try again.' },
      { status: 500 }
    );
  }
}
