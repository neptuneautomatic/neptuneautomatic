import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { signToken, setAuthCookie } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import {
  extractClientIp,
  resolveIpLocation,
  hashLoginOtp,
  verifyLoginOtpHash,
  recordLoginSecurityEvent,
  getSecurityOtpRecipient,
} from '@/lib/security/loginSecurity';
import { sendAdminLoginOtpEmail, sendBlockedLoginAlertEmail } from '@/lib/mailer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body?.action || 'login').trim();
    const emailInput = String(body?.email || '').toLowerCase().trim();
    const clientHintLocation = typeof body?.clientLocation === 'string' ? body.clientLocation : null;
    const ipAddress = extractClientIp(request);
    const userAgent = request.headers.get('user-agent') || 'Browser';
    const location = await resolveIpLocation(request, ipAddress, clientHintLocation);

    // -------------------------------------------------------------------------
    // STEP 2A: VERIFY OTP & ISSUE SESSION
    // -------------------------------------------------------------------------
    if (action === 'verify_otp') {
      const challengeId = String(body?.challengeId || '').trim();
      const otp = String(body?.otp || '').trim();

      if (!challengeId || !emailInput || !/^\d{6}$/.test(otp)) {
        return NextResponse.json(
          { error: 'Please enter a valid 6-digit verification OTP.' },
          { status: 400 }
        );
      }

      const challenge = await prisma.loginOtpChallenge.findUnique({
        where: { id: challengeId },
      });

      if (!challenge || challenge.email !== emailInput) {
        return NextResponse.json(
          { error: 'OTP verification session not found. Please sign in again.' },
          { status: 400 }
        );
      }

      if (challenge.usedAt) {
        return NextResponse.json(
          { error: 'This OTP has already been used. Please sign in again.' },
          { status: 400 }
        );
      }

      if (challenge.expiresAt < new Date()) {
        return NextResponse.json(
          { error: 'OTP has expired (10 minute limit). Please click Resend OTP or sign in again.' },
          { status: 400 }
        );
      }

      if (challenge.attempts >= 5) {
        return NextResponse.json(
          { error: 'Maximum OTP verification attempts exceeded. Please sign in again.' },
          { status: 429 }
        );
      }

      const validOtp = verifyLoginOtpHash(emailInput, otp, challenge.salt, challenge.otpHash);
      if (!validOtp) {
        await prisma.loginOtpChallenge.update({
          where: { id: challenge.id },
          data: { attempts: { increment: 1 } },
        });
        await recordLoginSecurityEvent({
          email: emailInput,
          userId: challenge.userId,
          status: 'otp_failed',
          ipAddress,
          location,
          userAgent,
          otpSentTo: challenge.otpSentTo,
          details: `Invalid OTP entered (attempt ${challenge.attempts + 1}/5)`,
        });
        return NextResponse.json(
          { error: 'Incorrect 6-digit OTP. Please check the verification email and try again.' },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: challenge.userId },
        include: { role: true },
      });

      if (!user || user.status !== 'active') {
        await recordLoginSecurityEvent({
          email: emailInput,
          userId: challenge.userId,
          status: 'blocked_inactive',
          ipAddress,
          location,
          userAgent,
          details: 'Account became inactive prior to OTP verification',
        });
        return NextResponse.json(
          { error: 'This user account is inactive or pending admin approval.' },
          { status: 403 }
        );
      }

      const tokenPayload = {
        userId: user.id,
        email: user.email,
        name: user.name,
        roleSlug: user.role.slug,
        roleName: user.role.name,
      };
      const token = signToken(tokenPayload, '7d');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.loginOtpChallenge.update({
          where: { id: challenge.id },
          data: { usedAt: new Date() },
        }),
        prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        }),
        prisma.loginSession.create({
          data: {
            userId: user.id,
            token,
            ipAddress,
            userAgent,
            expiresAt,
          },
        }),
      ]);

      await recordLoginSecurityEvent({
        email: user.email,
        userId: user.id,
        status: 'otp_verified_login',
        ipAddress,
        location,
        userAgent,
        otpSentTo: challenge.otpSentTo,
        details: `Verified via OTP (${challenge.otpSentTo})`,
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'LOGIN',
        entityType: 'auth',
        ipAddress,
        userAgent,
        details: {
          email: user.email,
          location,
          otpVerified: true,
          otpSentTo: challenge.otpSentTo,
        },
      });

      const response = NextResponse.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: {
            id: user.role.id,
            name: user.role.name,
            slug: user.role.slug,
          },
        },
        token,
        securityRecord: {
          email: user.email,
          ipAddress,
          location,
          otpSentTo: challenge.otpSentTo,
        },
      });

      setAuthCookie(response, token);
      return response;
    }

    // -------------------------------------------------------------------------
    // STEP 2B: RESEND OTP
    // -------------------------------------------------------------------------
    if (action === 'resend_otp') {
      const challengeId = String(body?.challengeId || '').trim();
      if (!challengeId || !emailInput) {
        return NextResponse.json({ error: 'Challenge ID and email are required' }, { status: 400 });
      }

      const priorChallenge = await prisma.loginOtpChallenge.findUnique({
        where: { id: challengeId },
      });

      if (!priorChallenge || priorChallenge.email !== emailInput || priorChallenge.usedAt) {
        return NextResponse.json(
          { error: 'Verification session expired. Please enter your password again.' },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: priorChallenge.userId },
        include: { role: true },
      });
      if (!user || user.status !== 'active') {
        return NextResponse.json(
          { error: 'Account inactive or not approved by administrator.' },
          { status: 403 }
        );
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const salt = crypto.randomBytes(12).toString('hex');
      const otpHash = hashLoginOtp(user.email, otp, salt);
      const otpRecipient = await getSecurityOtpRecipient();

      const newChallenge = await prisma.loginOtpChallenge.create({
        data: {
          userId: user.id,
          email: user.email,
          otpHash,
          salt,
          otpSentTo: otpRecipient,
          ipAddress,
          location,
          userAgent,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      const mailRes = await sendAdminLoginOtpEmail({
        recipientEmail: otpRecipient,
        loginEmail: user.email,
        userName: user.name,
        roleName: user.role.name,
        otp,
        ipAddress,
        location,
        userAgent,
      });

      if (!mailRes.success) {
        await prisma.loginOtpChallenge.delete({ where: { id: newChallenge.id } }).catch(() => {});
        await recordLoginSecurityEvent({
          email: user.email,
          userId: user.id,
          status: 'otp_delivery_failed',
          ipAddress,
          location,
          userAgent,
          otpSentTo: otpRecipient,
          details: mailRes.error || 'Resend OTP mail failed',
        });
        return NextResponse.json(
          { error: mailRes.error || `Unable to resend OTP email to ${otpRecipient}.` },
          { status: 503 }
        );
      }

      await recordLoginSecurityEvent({
        email: user.email,
        userId: user.id,
        status: 'otp_sent',
        ipAddress,
        location,
        userAgent,
        otpSentTo: otpRecipient,
        details: 'Resent 6-digit login OTP',
      });

      return NextResponse.json({
        requiresOtp: true,
        challengeId: newChallenge.id,
        email: user.email,
        expiresInSeconds: 600,
        message: 'Verification OTP sent to',
      });
    }

    // -------------------------------------------------------------------------
    // STEP 1: CREDENTIAL CHECK + UNREGISTERED BLOCK + OTP DISPATCH
    // -------------------------------------------------------------------------
    const password = String(body?.password || '');

    if (!emailInput || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: emailInput },
      include: {
        role: true,
      },
    });

    // Enforce admin-registered whitelist: block unregistered emails pending admin approval
    if (!user) {
      const existingReq = await prisma.loginAccessRequest.findUnique({
        where: { email: emailInput },
      });

      const nextStatus = existingReq?.status === 'rejected' ? 'rejected' : 'pending';

      await prisma.loginAccessRequest.upsert({
        where: { email: emailInput },
        update: {
          status: nextStatus,
          attemptCount: { increment: 1 },
          lastIpAddress: ipAddress,
          lastLocation: location,
          lastUserAgent: userAgent,
          lastAttemptAt: new Date(),
        },
        create: {
          email: emailInput,
          status: 'pending',
          attemptCount: 1,
          lastIpAddress: ipAddress,
          lastLocation: location,
          lastUserAgent: userAgent,
          lastAttemptAt: new Date(),
        },
      });

      await recordLoginSecurityEvent({
        email: emailInput,
        status: 'blocked_unregistered',
        ipAddress,
        location,
        userAgent,
        details:
          nextStatus === 'rejected'
            ? 'Blocked: previously rejected by admin'
            : 'Blocked: unregistered email awaiting admin approval',
      });

      await createAuditLog({
        userName: emailInput,
        action: 'LOGIN_BLOCKED_UNREGISTERED',
        entityType: 'auth',
        ipAddress,
        userAgent,
        details: { email: emailInput, location, status: nextStatus },
      });

      await prisma.notification
        .create({
          data: {
            title: 'Blocked Login: Unregistered Email',
            message: `${emailInput} attempted backend login from ${ipAddress} (${location}) and was blocked pending admin approval.`,
            type: 'warning',
            link: '/admin/users',
          },
        })
        .catch(() => {});

      const securityEmail = await getSecurityOtpRecipient();
      await sendBlockedLoginAlertEmail({
        recipientEmail: securityEmail,
        attemptedEmail: emailInput,
        ipAddress,
        location,
        userAgent,
      });

      return NextResponse.json(
        {
          error:
            nextStatus === 'rejected'
              ? `Access Blocked: ${emailInput} has been rejected by an administrator.`
              : `Access Blocked: "${emailInput}" is not registered by an administrator. Your attempt (IP: ${ipAddress}, Location: ${location}) has been logged and blocked until admin approval.`,
          code: 'UNREGISTERED_BLOCKED',
          email: emailInput,
          ipAddress,
          location,
        },
        { status: 403 }
      );
    }

    if (user.status !== 'active') {
      await recordLoginSecurityEvent({
        email: user.email,
        userId: user.id,
        status: 'blocked_inactive',
        ipAddress,
        location,
        userAgent,
        details: `Account status is "${user.status}"`,
      });
      return NextResponse.json(
        {
          error: `Access Blocked: Account "${user.email}" is currently ${user.status}. Please wait for administrator approval.`,
          code: 'ACCOUNT_BLOCKED',
        },
        { status: 403 }
      );
    }

    const isValidPassword = bcrypt.compareSync(password, user.passwordHash);
    if (!isValidPassword) {
      await recordLoginSecurityEvent({
        email: user.email,
        userId: user.id,
        status: 'failed_password',
        ipAddress,
        location,
        userAgent,
        details: 'Incorrect password submitted',
      });
      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'LOGIN_FAILED_PASSWORD',
        entityType: 'auth',
        ipAddress,
        userAgent,
        details: { email: user.email, location },
      });
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Generate & dispatch 6-digit OTP to security recipient (digital@neptuneindia.com)
    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(12).toString('hex');
    const otpHash = hashLoginOtp(user.email, otp, salt);
    const otpRecipient = await getSecurityOtpRecipient();

    const challenge = await prisma.loginOtpChallenge.create({
      data: {
        userId: user.id,
        email: user.email,
        otpHash,
        salt,
        otpSentTo: otpRecipient,
        ipAddress,
        location,
        userAgent,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    const mailRes = await sendAdminLoginOtpEmail({
      recipientEmail: otpRecipient,
      loginEmail: user.email,
      userName: user.name,
      roleName: user.role.name,
      otp,
      ipAddress,
      location,
      userAgent,
    });

    if (!mailRes.success) {
      await prisma.loginOtpChallenge.delete({ where: { id: challenge.id } }).catch(() => {});
      await recordLoginSecurityEvent({
        email: user.email,
        userId: user.id,
        status: 'otp_delivery_failed',
        ipAddress,
        location,
        userAgent,
        otpSentTo: otpRecipient,
        details: mailRes.error || 'Failed to deliver login OTP email',
      });
      return NextResponse.json(
        {
          error:
            mailRes.error ||
            'Unable to deliver verification OTP email right now. Please contact administrator.',
          code: 'OTP_DELIVERY_FAILED',
        },
        { status: 503 }
      );
    }

    await recordLoginSecurityEvent({
      email: user.email,
      userId: user.id,
      status: 'otp_sent',
      ipAddress,
      location,
      userAgent,
      otpSentTo: otpRecipient,
      details: 'Password verified; 6-digit OTP dispatched',
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'LOGIN_OTP_SENT',
      entityType: 'auth',
      ipAddress,
      userAgent,
      details: { email: user.email, location, otpSentTo: otpRecipient },
    });

    return NextResponse.json({
      requiresOtp: true,
      challengeId: challenge.id,
      email: user.email,
      expiresInSeconds: 600,
      message: 'Verification OTP sent to',
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error during login' },
      { status: 500 }
    );
  }
}
