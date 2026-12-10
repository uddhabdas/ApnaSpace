import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateCommunityPostInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class CommunityService {
  constructor(private readonly prisma: PrismaService) {}

  async listPosts() {
    const posts = await this.prisma.db.communityPost.findMany({
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    });
    const postIds = posts.map((p) => p.id);
    const votes = postIds.length
      ? await this.prisma.db.communityPollVote.groupBy({
          by: ['postId', 'optionKey'],
          where: { postId: { in: postIds } },
          _count: { _all: true },
        })
      : [];
    const tallies: Record<string, Record<string, number>> = {};
    for (const row of votes) {
      tallies[row.postId] ??= {};
      tallies[row.postId][row.optionKey] = row._count._all;
    }
    return {
      success: true,
      data: posts.map((p) => ({
        ...p,
        pollTallies: tallies[p.id] ?? {},
      })),
    };
  }

  async createPost(userId: string, input: CreateCommunityPostInput) {
    if (input.kind === 'POLL' && (!input.pollOptions || input.pollOptions.length < 2)) {
      throw new BadRequestException('Poll posts require at least two options');
    }
    const pollOptions =
      input.kind === 'POLL'
        ? input.pollOptions!.map((label, index) => ({ key: `opt_${index}`, label }))
        : null;
    const created = await this.prisma.db.communityPost.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        authorUserId: userId,
        kind: input.kind,
        title: input.title,
        body: input.body,
        pollOptions,
        pollEndsAt: input.pollEndsAt,
        pinned: input.pinned ?? false,
      },
    });
    return { success: true, data: created };
  }

  async vote(residentId: string, postId: string, optionKey: string) {
    const post = await this.prisma.db.communityPost.findFirst({ where: { id: postId } });
    if (!post || post.kind !== 'POLL') {
      throw new NotFoundException('Poll not found');
    }
    if (post.pollEndsAt && post.pollEndsAt < new Date()) {
      throw new BadRequestException('Poll has ended');
    }
    const options = (post.pollOptions as { key: string; label: string }[]) ?? [];
    if (!options.some((o) => o.key === optionKey)) {
      throw new BadRequestException('Invalid poll option');
    }
    await this.prisma.db.communityPollVote.upsert({
      where: { postId_residentId: { postId, residentId } },
      create: {
        tenantId: TenantContext.requireTenantId(),
        postId,
        residentId,
        optionKey,
      },
      update: { optionKey },
    });
    return this.listPosts();
  }
}