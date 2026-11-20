import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { sendTestEmail } from '@/lib/mailer';

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const targetEmail = body.email || user.email || 'connect@neptuneautomatic.com';

    await sendTestEmail(targetEmail);

    return NextResponse.json({
      success: true,
      message: `Verification test email sent to ${targetEmail} from connect@neptuneautomatic.com`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to send test email' }, { status: 400 });
  }
}
