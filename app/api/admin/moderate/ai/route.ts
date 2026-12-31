import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/api-auth";
import { authorizeAdmin } from "@/lib/admin-helpers";

/**
 * AI-powered content moderation
 * In production, integrate with services like:
 * - OpenAI Moderation API
 * - Google Cloud Natural Language API
 * - AWS Comprehend
 * - Azure Content Moderator
 */

interface ModerationResult {
  flagged: boolean;
  categories: {
    hate: boolean;
    harassment: boolean;
    selfHarm: boolean;
    sexual: boolean;
    violence: boolean;
    spam: boolean;
  };
  scores: {
    hate: number;
    harassment: number;
    selfHarm: number;
    sexual: number;
    violence: number;
    spam: number;
  };
  confidence: number;
}

/**
 * Simple content moderation using keyword matching
 * In production, replace with actual AI service
 */
function moderateContent(content: string): ModerationResult {
  const lowerContent = content.toLowerCase();
  
  // Simple keyword-based detection (replace with AI in production)
  const hateKeywords = ["hate", "discriminat"];
  const harassmentKeywords = ["harass", "bully", "threat"];
  const sexualKeywords = ["xxx", "porn"];
  const violenceKeywords = ["kill", "attack", "violence"];
  const spamKeywords = ["click here", "buy now", "limited offer", "free money"];

  const hate = hateKeywords.some(kw => lowerContent.includes(kw));
  const harassment = harassmentKeywords.some(kw => lowerContent.includes(kw));
  const sexual = sexualKeywords.some(kw => lowerContent.includes(kw));
  const violence = violenceKeywords.some(kw => lowerContent.includes(kw));
  const spam = spamKeywords.some(kw => lowerContent.includes(kw));

  const flagged = hate || harassment || sexual || violence || spam;

  return {
    flagged,
    categories: {
      hate,
      harassment,
      selfHarm: false,
      sexual,
      violence,
      spam
    },
    scores: {
      hate: hate ? 0.8 : 0.1,
      harassment: harassment ? 0.8 : 0.1,
      selfHarm: 0.0,
      sexual: sexual ? 0.9 : 0.1,
      violence: violence ? 0.8 : 0.1,
      spam: spam ? 0.7 : 0.1
    },
    confidence: flagged ? 0.85 : 0.95
  };
}

/**
 * POST /api/admin/moderate/ai
 * AI-powered content moderation
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  
  // Check admin access
  const authError = authorizeAdmin(session);
  if (authError) {
    return NextResponse.json(
        { error: authError.error  },
        { status: authError.status });
  }

  const bodySchema = z.object({
    contentType: z.enum(["post", "comment", "message", "profile", "article"]),
    contentId: z.string(),
    content: z.string(),
    autoAction: z.boolean().default(false), // Automatically take action if flagged
  });

  const body = await req.json();
  const validation = bodySchema.safeParse(body);

  if (!validation.success) {
    return NextResponse.json(
        { error: "Invalid request", details: validation.error.issues  },
        { status: 400 }
    );
  }

  const { contentType, contentId, content, autoAction } = validation.data;

  // Perform AI moderation
  const result = moderateContent(content);

  // Store moderation result
  const moderationLog = await prisma.moderationLog.create({
    data: {
      id: crypto.randomUUID(),
      moderatorId: session?.user?.id || "",
      contentType: contentType.toUpperCase(),
      contentId,
      action: result.flagged ? (autoAction ? "REMOVE_CONTENT" : "WARN") : "DISMISS",
      reason: result.flagged
        ? `AI detected: ${Object.keys(result.categories).filter(k => result.categories[k as keyof typeof result.categories]).join(", ")}`
        : "Content passed AI moderation",
      notes: JSON.stringify({
        aiModeration: true,
        moderationResult: result,
        autoAction
      })
    }
  });

  // If auto-action is enabled and content is flagged, take action
  if (autoAction && result.flagged) {
    try {
      switch (contentType) {
        case "post":
          await prisma.post.update({
            where: { id: contentId },
            data: { 
              content: "[Content removed by AI moderation]"
            }
          });
          break;
        case "comment":
          await prisma.comment.update({
            where: { id: contentId },
            data: { 
              content: "[Comment removed by AI moderation]"
            }
          });
          break;
        case "article":
          await prisma.article.update({
            where: { id: contentId },
            data: { 
              content: "[Article removed by AI moderation]"
            }
          });
          break;
      }
    } catch (error) {
      console.error("Error auto-moderating content:", error);
    }
  }

  return NextResponse.json({
    moderationLog,
    result,
    action: result.flagged ? (autoAction ? "removed" : "flagged") : "approved"
  });
}

/**
 * GET /api/admin/moderate/ai/batch
 * Batch moderate recent content
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  
  // Check admin access
  const authError = authorizeAdmin(session);
  if (authError) {
    return NextResponse.json(
        { error: authError.error  },
        { status: authError.status });
  }

  const { searchParams } = new URL(req.url);
  const hours = parseInt(searchParams.get("hours") || "24");
  const limit = parseInt(searchParams.get("limit") || "50");

  const since = new Date();
  since.setHours(since.getHours() - hours);

  // Get recent posts for moderation
  const recentPosts = await prisma.post.findMany({
    where: {
      createdAt: { gte: since }
    },

    select: {
      id: true,
      authorId: true,
      createdAt: true,
      content: true
    },
    orderBy: { createdAt: "desc" },

    take: limit
  });

  // Get recent comments
  const recentComments = await prisma.comment.findMany({
    where: {
      createdAt: { gte: since }
    },
    select: {
      id: true,
      authorId: true,
      createdAt: true,
      content: true
    },
    orderBy: { createdAt: "desc" },
    take: limit
  });

  // Moderate all content
  const results = [];

  for (const post of recentPosts) {
    const moderation = moderateContent(post.content);
    if (moderation.flagged) {
      results.push({
        contentType: "post",
        contentId: post.id,
        authorId: post.authorId,
        content: post.content.substring(0, 100) + "...",
        moderation,
        createdAt: post.createdAt
      });
    }
  }

  for (const comment of recentComments) {
    const moderation = moderateContent(comment.content);
    if (moderation.flagged) {
      results.push({
        contentType: "comment",
        contentId: comment.id,
        authorId: comment.authorId,
        content: comment.content.substring(0, 100) + "...",
        moderation,
        createdAt: comment.createdAt
      });
    }
  }

  return NextResponse.json({
    totalScanned: recentPosts.length + recentComments.length,
    flaggedCount: results.length,
    flaggedContent: results
  });
}
