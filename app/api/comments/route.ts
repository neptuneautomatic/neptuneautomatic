import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;

function sanitizePlainComment(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

async function getCommentDepth(parentId: string | null | undefined): Promise<number> {
  let depth = 0;
  let curId = parentId;
  while (curId && depth < 10) {
    const parent = await prisma.blogComment.findUnique({
      where: { id: curId },
      select: { parentId: true },
    });
    if (!parent) break;
    depth++;
    curId = parent.parentId;
  }
  return depth;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const publicPostSlug = searchParams.get('postSlug');
  const adminMode = searchParams.get('admin') === '1';

  // Public read mode for published blog post comments (approved ONLY, never exposes emails/IPs)
  if (publicPostSlug && !adminMode) {
    try {
      const approved = await prisma.blogComment.findMany({
        where: { postSlug: publicPostSlug, status: 'approved' },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          postSlug: true,
          parentId: true,
          authorName: true,
          authorWebsite: true,
          content: true,
          isAdminReply: true,
          adminAuthorName: true,
          createdAt: true,
        },
      });

      const maxDepthSetting = await prisma.websiteSetting.findUnique({
        where: { key: 'blog_comment_max_depth' },
      });
      const maxDepth = Math.min(5, Math.max(1, Number(maxDepthSetting?.value || 3)));

      return NextResponse.json({
        comments: approved,
        approvedCount: approved.length,
        maxDepth,
      });
    } catch (error: any) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  // Admin moderation read mode
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const status = searchParams.get('status') || 'all';
    const postSlug = searchParams.get('filterPost') || '';
    const search = (searchParams.get('search') || '').trim();
    const authorFilter = (searchParams.get('author') || '').trim();
    const sortDir = searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc';

    const where: any = {};
    if (status === 'all') {
      where.status = { not: 'trash' };
    } else {
      where.status = status;
    }
    if (postSlug && postSlug !== 'all') where.postSlug = postSlug;
    if (authorFilter) where.authorName = { contains: authorFilter };
    if (search) {
      where.OR = [
        { content: { contains: search } },
        { authorName: { contains: search } },
        { authorEmail: { contains: search } },
        { postSlug: { contains: search } },
      ];
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [comments, allStats, postsList] = await Promise.all([
      prisma.blogComment.findMany({
        where,
        orderBy: { createdAt: sortDir },
        include: {
          post: { select: { title: true, slug: true } },
          parent: { select: { id: true, authorName: true, content: true } },
        },
        take: 300,
      }),
      prisma.blogComment.findMany({
        select: { status: true, createdAt: true },
      }),
      prisma.post.findMany({
        where: { deletedAt: null },
        select: { slug: true, title: true },
        orderBy: { title: 'asc' },
      }),
    ]);

    const todayCount = allStats.filter((c) => new Date(c.createdAt) >= startOfToday).length;

    return NextResponse.json({
      comments,
      posts: postsList,
      stats: {
        total: allStats.filter((c) => c.status !== 'trash').length,
        pending: allStats.filter((c) => c.status === 'pending').length,
        approved: allStats.filter((c) => c.status === 'approved').length,
        rejected: allStats.filter((c) => c.status === 'rejected').length,
        spam: allStats.filter((c) => c.status === 'spam').length,
        trash: allStats.filter((c) => c.status === 'trash').length,
        todayCount,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Anti-spam honeypot check
    if (body.website_hp && String(body.website_hp).trim().length > 0) {
      return NextResponse.json({ error: 'Spam check rejected submission.' }, { status: 400 });
    }

    const postSlug = String(body.postSlug || '').trim();
    const authorName = sanitizePlainComment(body.authorName || body.name || '');
    const authorEmail = String(body.authorEmail || body.email || '').trim().toLowerCase();
    const rawWebsite = String(body.authorWebsite || body.website || '').trim();
    const content = sanitizePlainComment(body.content || body.comment || '');
    const parentId = body.parentId ? String(body.parentId).trim() : null;

    if (!postSlug) {
      return NextResponse.json({ error: 'Target blog post is required.' }, { status: 400 });
    }
    if (!authorName || authorName.length < 2) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!authorEmail || !EMAIL_RE.test(authorEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (rawWebsite && !URL_RE.test(rawWebsite)) {
      return NextResponse.json(
        { error: 'Optional website URL must begin with http:// or https://.' },
        { status: 400 }
      );
    }
    if (!content || content.length < 3 || content.length > 3000) {
      return NextResponse.json(
        { error: 'Please write a comment between 3 and 3000 characters.' },
        { status: 400 }
      );
    }

    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '127.0.0.1';

    // Rate limiting (max 6 submissions per IP in 15 min)
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);
    const recentIpCount = await prisma.blogComment.count({
      where: { ipAddress: clientIp, createdAt: { gte: fifteenMinAgo } },
    });
    if (recentIpCount >= 6) {
      return NextResponse.json(
        { error: 'Too many comments submitted recently. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    // Duplicate guard (same email + blog + identical text in last 2 min)
    const twoMinAgo = new Date(Date.now() - 120 * 1000);
    const duplicate = await prisma.blogComment.findFirst({
      where: { postSlug, authorEmail, content, createdAt: { gte: twoMinAgo } },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: 'This comment was already submitted and is awaiting moderation.' },
        { status: 409 }
      );
    }

    // Check max nesting level
    let finalParentId: string | null = parentId;
    if (parentId) {
      const maxDepthSetting = await prisma.websiteSetting.findUnique({
        where: { key: 'blog_comment_max_depth' },
      });
      const maxDepth = Math.min(5, Math.max(1, Number(maxDepthSetting?.value || 3)));
      const parentDepth = await getCommentDepth(parentId);
      if (parentDepth + 1 >= maxDepth) {
        const parentRec = await prisma.blogComment.findUnique({
          where: { id: parentId },
          select: { parentId: true },
        });
        finalParentId = parentRec?.parentId || null;
      }
    }

    const dbPost = await prisma.post.findUnique({
      where: { slug: postSlug },
      select: { id: true, title: true },
    });

    const created = await prisma.blogComment.create({
      data: {
        postId: dbPost?.id || null,
        postSlug,
        parentId: finalParentId,
        authorName,
        authorEmail,
        authorWebsite: rawWebsite || null,
        content,
        status: 'pending',
        ipAddress: clientIp,
        userAgent: request.headers.get('user-agent')?.slice(0, 255) || null,
      },
    });

    await prisma.notification.create({
      data: {
        title: `New Pending Comment by ${authorName}`,
        message: `On article "/blogs/${postSlug}": "${content.slice(0, 90)}${content.length > 90 ? '...' : ''}"`,
        type: 'info',
        link: '/admin/comments',
      },
    });

    return NextResponse.json(
      {
        success: true,
        commentId: created.id,
        status: 'pending',
        message: 'Your comment has been submitted successfully and is awaiting administrator approval.',
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action, id, ids, content, replyText } = body;

    // Bulk status moderation (approve, reject, spam, trash, restore, permanent_delete)
    if (Array.isArray(ids) && ids.length > 0 && action) {
      if (action === 'permanent_delete') {
        await prisma.blogComment.deleteMany({ where: { id: { in: ids } } });
      } else {
        const targetStatus =
          action === 'approve'
            ? 'approved'
            : action === 'reject'
              ? 'rejected'
              : action === 'restore'
                ? 'pending'
                : action;
        await prisma.blogComment.updateMany({
          where: { id: { in: ids } },
          data: { status: targetStatus },
        });
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: `BULK_${String(action).toUpperCase()}_COMMENTS`,
        entityType: 'comment',
        details: { count: ids.length },
      });
      revalidateSite(['/blogs']);
      return NextResponse.json({ success: true, count: ids.length });
    }

    if (!id) return NextResponse.json({ error: 'Comment ID required' }, { status: 400 });
    const existing = await prisma.blogComment.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Comment not found' }, { status: 404 });

    // Official admin threaded reply (automatically approved)
    if (action === 'reply' && replyText) {
      const cleanReply = sanitizePlainComment(replyText);
      if (!cleanReply) return NextResponse.json({ error: 'Reply text cannot be empty.' }, { status: 400 });

      // Ensure parent is approved when replying
      if (existing.status === 'pending') {
        await prisma.blogComment.update({
          where: { id: existing.id },
          data: { status: 'approved' },
        });
      }

      const reply = await prisma.blogComment.create({
        data: {
          postId: existing.postId,
          postSlug: existing.postSlug,
          parentId: existing.id,
          authorName: user.name,
          authorEmail: user.email,
          content: cleanReply,
          status: 'approved',
          isAdminReply: true,
          adminUserId: user.id,
          adminAuthorName: user.name,
        },
      });

      revalidateSite([`/blogs/${existing.postSlug}`, '/blogs']);
      return NextResponse.json({ success: true, reply });
    }

    if (action === 'edit' && content !== undefined) {
      const clean = sanitizePlainComment(content);
      const updated = await prisma.blogComment.update({
        where: { id },
        data: { content: clean },
      });
      revalidateSite([`/blogs/${existing.postSlug}`]);
      return NextResponse.json({ success: true, comment: updated });
    }

    const statusMap: Record<string, string> = {
      approve: 'approved',
      reject: 'rejected',
      spam: 'spam',
      trash: 'trash',
      restore: 'pending',
    };

    const nextStatus = statusMap[action] || body.status;
    if (!nextStatus) return NextResponse.json({ error: 'Valid moderation action or status required.' }, { status: 400 });

    const updated = await prisma.blogComment.update({
      where: { id },
      data: { status: nextStatus },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: `COMMENT_${nextStatus.toUpperCase()}`,
      entityType: 'comment',
      entityId: id,
      details: { postSlug: existing.postSlug, visitorName: existing.authorName },
    });

    revalidateSite([`/blogs/${existing.postSlug}`, '/blogs']);
    return NextResponse.json({ success: true, comment: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const permanent = searchParams.get('permanent') === 'true';
    if (!id) return NextResponse.json({ error: 'Comment ID required' }, { status: 400 });

    const existing = await prisma.blogComment.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Comment not found' }, { status: 404 });

    if (permanent) {
      await prisma.blogComment.delete({ where: { id } });
    } else {
      await prisma.blogComment.update({ where: { id }, data: { status: 'trash' } });
    }

    revalidateSite([`/blogs/${existing.postSlug}`]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
