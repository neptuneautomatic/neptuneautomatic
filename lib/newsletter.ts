import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { createTransporter, getEmailSettings } from '@/lib/mailer';

const SUBSCRIBERS_FILE = path.join(process.cwd(), 'data', 'newsletterSubscribers.json');
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.neptuneautomatic.com';

export interface NewsletterSubscriberRecord {
  email: string;
  name?: string;
  sourcePage?: string;
  subscribedAt: string;
}

export interface PromoBlogSummary {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  image: string;
  date: string;
}

function readLocalSubscribers(): NewsletterSubscriberRecord[] {
  try {
    if (!fs.existsSync(SUBSCRIBERS_FILE)) return [];
    const raw = fs.readFileSync(SUBSCRIBERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSubscribers(list: NewsletterSubscriberRecord[]) {
  try {
    const dir = path.dirname(SUBSCRIBERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Newsletter] Could not persist subscriber list file:', err);
  }
}

export function registerNewsletterSubscriber(
  email: string,
  meta?: { name?: string; sourcePage?: string }
): void {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return;

  const existing = readLocalSubscribers();
  const idx = existing.findIndex((s) => s.email.toLowerCase() === normalized);
  const record: NewsletterSubscriberRecord = {
    email: normalized,
    name: meta?.name?.trim() || (idx >= 0 ? existing[idx].name : undefined),
    sourcePage: meta?.sourcePage || (idx >= 0 ? existing[idx].sourcePage : '/'),
    subscribedAt: idx >= 0 ? existing[idx].subscribedAt : new Date().toISOString(),
  };

  if (idx >= 0) {
    existing[idx] = record;
  } else {
    existing.push(record);
  }
  writeLocalSubscribers(existing);
}

export async function getAllNewsletterSubscribers(): Promise<string[]> {
  const emailSet = new Set<string>();

  for (const sub of readLocalSubscribers()) {
    if (sub.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sub.email)) {
      emailSet.add(sub.email.trim().toLowerCase());
    }
  }

  try {
    const rows = await prisma.formSubmission.findMany({
      where: {
        OR: [{ formSlug: 'newsletter' }, { formSlug: 'blog-newsletter' }],
      },
      select: { email: true },
    });
    for (const row of rows) {
      if (row.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
        emailSet.add(row.email.trim().toLowerCase());
      }
    }
  } catch {
    // Database may be offline or unmigrated; local file list remains authoritative fallback.
  }

  return Array.from(emailSet);
}

export async function getLatestPublishedBlogs(limit: number = 3): Promise<PromoBlogSummary[]> {
  const bySlug = new Map<string, PromoBlogSummary>();

  try {
    const dbPosts = await prisma.post.findMany({
      where: { status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: limit * 2,
      include: {
        categories: { include: { category: true } },
      },
    });
    for (const p of dbPosts) {
      bySlug.set(p.slug, {
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt || 'Read the latest engineering guide from Neptune Automatic.',
        category: p.categories[0]?.category?.name || 'Engineering Insights',
        readTime: p.readTime || '5 min read',
        image: p.featuredImage || '/assets/images/product-boom-barrier.jpg',
        date: (p.publishedAt || p.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      });
    }
  } catch {
    // Fallback cleanly to static blog posts below.
  }

  const sortedStatic = [...ALL_BLOG_POSTS].sort((a, b) => {
    const ta = new Date(a.rawDate || a.date).getTime();
    const tb = new Date(b.rawDate || b.date).getTime();
    return (isNaN(tb) ? 0 : tb) - (isNaN(ta) ? 0 : ta);
  });

  for (const post of sortedStatic) {
    if (!bySlug.has(post.slug)) {
      bySlug.set(post.slug, {
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        category: post.category,
        readTime: post.readTime,
        image: post.image,
        date: post.date,
      });
    }
  }

  return Array.from(bySlug.values()).slice(0, limit);
}

function getLogoAttachment() {
  const logoFilePath = path.join(process.cwd(), 'public', 'assets', 'images', 'logo.png');
  const hasLocalLogo = fs.existsSync(logoFilePath);
  return {
    logoSrc: hasLocalLogo ? 'cid:neptune-logo' : `${SITE_URL}/assets/images/logo.png`,
    attachments: hasLocalLogo
      ? [
          {
            filename: 'neptune-logo.png',
            path: logoFilePath,
            cid: 'neptune-logo',
          },
        ]
      : undefined,
  };
}

function buildBlogPromoHtml(
  blogs: PromoBlogSummary[],
  headline: string,
  introText: string,
  logoSrc: string
): string {
  const cardsHtml = blogs
    .map((b) => {
      const articleUrl = `${SITE_URL}/blogs/${b.slug}/`;
      return `
        <tr>
          <td style="padding: 0 0 18px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border: 1px solid #e2e8f0; border-radius: 10px; background-color: #f8fafc;">
              <tr>
                <td style="padding: 18px 20px;">
                  <div style="font-size: 11px; font-weight: 800; color: #D32628; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px;">
                    ${b.category} &bull; ${b.date} &bull; ${b.readTime}
                  </div>
                  <div style="font-size: 17px; font-weight: 800; color: #01358B; line-height: 1.35; margin-bottom: 8px;">
                    <a href="${articleUrl}" style="color: #01358B; text-decoration: none;">${b.title}</a>
                  </div>
                  <div style="font-size: 13.5px; color: #475569; line-height: 1.6; margin-bottom: 14px;">
                    ${b.excerpt}
                  </div>
                  <a href="${articleUrl}" style="display: inline-block; background-color: #01358B; color: #ffffff; text-decoration: none; padding: 9px 16px; border-radius: 6px; font-size: 13px; font-weight: 700;">
                    Read Full Article &rarr;
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${headline} — Neptune Automatic</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px 12px; color: #0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 620px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 6px 24px rgba(10,17,40,0.08);">
    <tr>
      <td style="padding: 26px 28px 20px; text-align: center; border-top: 4px solid #01358B; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
        <img src="${logoSrc}" alt="Neptune Automatic" width="200" style="display: inline-block; max-width: 200px; height: auto; border: 0;" />
        <div style="font-size: 12.5px; color: #64748b; font-weight: 600; margin-top: 8px;">
          Engineering Insights, Smart Parking &amp; Access Automation Bulletins
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding: 28px;">
        <div style="display: inline-block; background-color: #EFF6FF; color: #01358B; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px;">
          Neptune Insights Bulletin
        </div>
        <h1 style="font-size: 22px; font-weight: 800; color: #0A1128; margin: 0 0 12px 0; line-height: 1.3;">
          ${headline}
        </h1>
        <p style="font-size: 14.5px; color: #334155; line-height: 1.65; margin: 0 0 22px 0;">
          ${introText}
        </p>
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          ${cardsHtml}
        </table>
        <div style="margin-top: 8px; padding: 16px; background: linear-gradient(135deg, #062179 0%, #2d50a1 100%); border-radius: 8px; text-align: center;">
          <div style="color: #ffffff; font-size: 14px; font-weight: 700; margin-bottom: 8px;">
            Planning an Access Control or Smart Parking Deployment?
          </div>
          <a href="${SITE_URL}/contact/" style="display: inline-block; background-color: #42aae0; color: #ffffff; text-decoration: none; padding: 9px 18px; border-radius: 6px; font-size: 13px; font-weight: 700;">
            Consult a Neptune Engineer
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="background-color: #0A1128; padding: 20px 28px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.6;">
        &copy; ${new Date().getFullYear()} Neptune Automatic Pvt. Ltd. All rights reserved.<br/>
        <a href="${SITE_URL}/blogs/" style="color: #56ACDD; text-decoration: none;">Explore All Blogs</a> &bull;
        <a href="${SITE_URL}/products/" style="color: #56ACDD; text-decoration: none;">Product Catalog</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Dispatches the latest newly published engineering blogs digest right after a user registers for the newsletter.
 */
export async function sendLatestBlogsPromoToSubscriber(targetEmail: string): Promise<void> {
  try {
    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);
    const latestBlogs = await getLatestPublishedBlogs(3);
    if (latestBlogs.length === 0) return;

    const { logoSrc, attachments } = getLogoAttachment();
    const html = buildBlogPromoHtml(
      latestBlogs,
      'Latest Engineering Insights & New Blogs from Neptune Automatic',
      'Thank you for subscribing to Neptune Automatic updates! Here are our newest technical articles on smart parking automation, hostile vehicle mitigation, and high-speed barrier engineering.',
      logoSrc
    );

    if (!transporter) {
      console.log(`[Newsletter Mock] Latest blogs promo ready for ${targetEmail} (${latestBlogs.length} articles)`);
      return;
    }

    await transporter.sendMail({
      from: `"${settings.fromName}" <${settings.fromEmail}>`,
      to: targetEmail,
      replyTo: settings.fromEmail,
      subject: `Welcome to Neptune Insights — Latest Engineering Blogs & Updates`,
      html,
      attachments,
    });
    console.log(`[Newsletter] Promotional blog digest sent to subscriber: ${targetEmail}`);
  } catch (err: any) {
    console.error('[Newsletter] Error sending welcome blog digest:', err?.message || err);
  }
}

/**
 * Broadcasts a promotional email featuring a newly generated/published blog post to all registered subscribers.
 */
export async function broadcastNewBlogToSubscribers(blog: PromoBlogSummary): Promise<{ sent: number }> {
  try {
    const subscribers = await getAllNewsletterSubscribers();
    if (subscribers.length === 0) {
      return { sent: 0 };
    }

    const settings = await getEmailSettings();
    const transporter = createTransporter(settings);
    const { logoSrc, attachments } = getLogoAttachment();

    const html = buildBlogPromoHtml(
      [blog],
      `New Article Published: ${blog.title}`,
      'We have just published a new technical article from the Neptune Automatic Engineering Team. Read the full breakdown below:',
      logoSrc
    );

    if (!transporter) {
      console.log(`[Newsletter Mock] Would broadcast "${blog.title}" to ${subscribers.length} subscribers.`);
      return { sent: 0 };
    }

    let sent = 0;
    for (const email of subscribers) {
      try {
        await transporter.sendMail({
          from: `"${settings.fromName}" <${settings.fromEmail}>`,
          to: email,
          replyTo: settings.fromEmail,
          subject: `New Blog: ${blog.title} | Neptune Automatic`,
          html,
          attachments,
        });
        sent++;
      } catch (sendErr: any) {
        console.warn(`[Newsletter] Failed sending to ${email}:`, sendErr?.message || sendErr);
      }
    }

    console.log(`[Newsletter] Broadcast "${blog.title}" to ${sent}/${subscribers.length} subscribers.`);
    return { sent };
  } catch (err: any) {
    console.error('[Newsletter] Broadcast error:', err?.message || err);
    return { sent: 0 };
  }
}
