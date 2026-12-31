// Advanced Search with Filters
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { searchContent, searchJobs, searchPeople } from '@/lib/advanced-search';
import { getUserPremiumTier } from '@/lib/premium-middleware';

type AdvancedType = 'all' | 'people' | 'jobs' | 'content' | 'posts';
type ConnectionDegree = 'first' | 'second' | 'third';
type ContentSort = 'relevance' | 'date' | 'engagement';

type AdvancedSearchFilters = {
  query?: string;
  location?: string;
  currentCompany?: string;
  pastCompany?: string;
  skills?: string[];
  connections?: ConnectionDegree;
  remote?: boolean;
  employmentType?: string;
  salaryMin?: number;
  salaryMax?: number;
  postedWithin?: number;
  authorId?: string;
  fromDate?: Date;
  toDate?: Date;
  hasMedia?: boolean;
  sortBy?: ContentSort;
  limit?: number;
  offset?: number;
};

type PersonSkill = {
  id: string;
  name: string;
};

type PersonExperience = {
  id: string;
  title: string;
  company: string;
  isCurrent: boolean;
};

type PersonProfile = {
  headline: string | null;
  bio: string | null;
  about: string | null;
  location: string | null;
  skills?: PersonSkill[];
  experiences?: PersonExperience[];
};

type PersonSearchUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  status: string;
  premiumTier: string;
  createdAt: Date;
  profile: PersonProfile | null;
};

function parseBoolean(value: string | null): boolean | undefined {
  if (value == null) return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function parseNumber(value: string | null): number | undefined {
  if (value == null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseStringArray(value: string | null): string[] | undefined {
  if (value == null || value.trim() === '') return undefined;
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function parseConnections(value: unknown): ConnectionDegree | undefined {
  if (value === 'first' || value === 'second' || value === 'third') {
    return value;
  }
  return undefined;
}

function parseSortBy(value: unknown): ContentSort | undefined {
  if (value === 'relevance' || value === 'date' || value === 'engagement') {
    return value;
  }
  return undefined;
}

async function runAdvancedSearch(
  type: AdvancedType,
  filters: AdvancedSearchFilters,
  userId: string
) {
  const normalizedType: Exclude<AdvancedType, 'posts'> | 'all' =
    type === 'posts' ? 'content' : type;

  const sanitizePeople = (users: PersonSearchUser[]) =>
    users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      status: user.status,
      premiumTier: user.premiumTier,
      createdAt: user.createdAt,
      profile: user.profile
        ? {
            headline: user.profile.headline,
            bio: user.profile.bio,
            about: user.profile.about,
            location: user.profile.location,
            skills: Array.isArray(user.profile.skills)
              ? user.profile.skills.map((skill) => ({
                  id: skill.id,
                  name: skill.name,
                }))
              : [],
            experiences: Array.isArray(user.profile.experiences)
              ? user.profile.experiences.map((experience) => ({
                  id: experience.id,
                  title: experience.title,
                  company: experience.company,
                  isCurrent: experience.isCurrent,
                }))
              : [],
          }
        : null,
    }));

  if (normalizedType === 'people') {
    const result = await searchPeople(
      {
        query: filters.query,
        location: filters.location,
        currentCompany: filters.currentCompany,
        pastCompany: filters.pastCompany,
        skills: filters.skills,
        connections: filters.connections,
        limit: filters.limit,
        offset: filters.offset,
      },
      userId
    );

    return {
      type,
      total: result.total,
      results: sanitizePeople(result.users),
    };
  }

  if (normalizedType === 'jobs') {
    const result = await searchJobs({
      query: filters.query,
      location: filters.location,
      remote: filters.remote,
      employmentType: filters.employmentType,
      salaryMin: filters.salaryMin,
      salaryMax: filters.salaryMax,
      postedWithin: filters.postedWithin,
      limit: filters.limit,
      offset: filters.offset,
    });

    return {
      type,
      total: result.total,
      results: result.jobs,
    };
  }

  if (normalizedType === 'content') {
    const result = await searchContent(
      {
        query: filters.query,
        authorId: filters.authorId,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        hasMedia: filters.hasMedia,
        sortBy: filters.sortBy,
        limit: filters.limit,
        offset: filters.offset,
      },
      userId
    );

    return {
      type: type === 'posts' ? 'posts' : 'content',
      total: result.total,
      results: result.posts,
    };
  }

  const [people, jobs, content] = await Promise.all([
    searchPeople(
      {
        query: filters.query,
        location: filters.location,
        currentCompany: filters.currentCompany,
        pastCompany: filters.pastCompany,
        skills: filters.skills,
        connections: filters.connections,
        limit: filters.limit,
        offset: filters.offset,
      },
      userId
    ),
    searchJobs({
      query: filters.query,
      location: filters.location,
      remote: filters.remote,
      employmentType: filters.employmentType,
      salaryMin: filters.salaryMin,
      salaryMax: filters.salaryMax,
      postedWithin: filters.postedWithin,
      limit: filters.limit,
      offset: filters.offset,
    }),
    searchContent(
      {
        query: filters.query,
        authorId: filters.authorId,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        hasMedia: filters.hasMedia,
        sortBy: filters.sortBy,
        limit: filters.limit,
        offset: filters.offset,
      },
      userId
    ),
  ]);

  return {
    type: 'all',
    total: people.total + jobs.total + content.total,
    results: {
      people: sanitizePeople(people.users),
      jobs: jobs.jobs,
      posts: content.posts,
      content: content.posts,
      totals: {
        people: people.total,
        jobs: jobs.total,
        posts: content.total,
        content: content.total,
      },
    },
  };
}

async function assertAdvancedSearchAccess() {
  const tier = await getUserPremiumTier();
  if (tier === 'FREE') {
    return NextResponse.json(
      {
        error: 'Advanced search requires Premium subscription',
        upgradeRequired: true,
        feature: 'advanced_search',
      },
      { status: 403 }
    );
  }

  return null;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const accessError = await assertAdvancedSearchAccess();
  if (accessError) {
    return accessError;
  }

  try {
    const body = await req.json().catch(() => ({}));
    const requestedType = (body?.type ?? 'all') as AdvancedType;
    const type: AdvancedType = ['all', 'people', 'jobs', 'content', 'posts'].includes(requestedType)
      ? requestedType
      : 'all';

    const filters = {
      query: body?.query ?? body?.q,
      location: body?.location,
      currentCompany: body?.currentCompany,
      pastCompany: body?.pastCompany,
      skills: Array.isArray(body?.skills) ? body.skills : undefined,
      connections: parseConnections(body?.connections),
      remote: typeof body?.remote === 'boolean' ? body.remote : undefined,
      employmentType: body?.employmentType,
      salaryMin: typeof body?.salaryMin === 'number' ? body.salaryMin : undefined,
      salaryMax: typeof body?.salaryMax === 'number' ? body.salaryMax : undefined,
      postedWithin: typeof body?.postedWithin === 'number' ? body.postedWithin : undefined,
      authorId: body?.authorId,
      fromDate: body?.fromDate ? new Date(body.fromDate) : undefined,
      toDate: body?.toDate ? new Date(body.toDate) : undefined,
      hasMedia: typeof body?.hasMedia === 'boolean' ? body.hasMedia : undefined,
      sortBy: parseSortBy(body?.sortBy),
      limit: typeof body?.limit === 'number' ? body.limit : 20,
      offset: typeof body?.offset === 'number' ? body.offset : 0,
    };

    const searchResult = await runAdvancedSearch(type, filters, session.user.id);
    return NextResponse.json({
      success: true,
      ...searchResult,
    });
  } catch (error) {
    console.error('Advanced search POST error:', error);
    return NextResponse.json(
      { error: 'Failed to perform advanced search' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const accessError = await assertAdvancedSearchAccess();
  if (accessError) {
    return accessError;
  }

  try {
    const { searchParams } = new URL(req.url);
    const requestedType = (searchParams.get('type') ?? 'all') as AdvancedType;
    const type: AdvancedType = ['all', 'people', 'jobs', 'content', 'posts'].includes(requestedType)
      ? requestedType
      : 'all';

    const filters = {
      query: searchParams.get('query') ?? searchParams.get('q') ?? undefined,
      location: searchParams.get('location') ?? undefined,
      currentCompany: searchParams.get('currentCompany') ?? undefined,
      pastCompany: searchParams.get('pastCompany') ?? undefined,
      skills: parseStringArray(searchParams.get('skills')),
      connections: parseConnections(searchParams.get('connections')),
      remote: parseBoolean(searchParams.get('remote')),
      employmentType: searchParams.get('employmentType') ?? undefined,
      salaryMin: parseNumber(searchParams.get('salaryMin')),
      salaryMax: parseNumber(searchParams.get('salaryMax')),
      postedWithin: parseNumber(searchParams.get('postedWithin')),
      authorId: searchParams.get('authorId') ?? undefined,
      fromDate: searchParams.get('fromDate') ? new Date(searchParams.get('fromDate')!) : undefined,
      toDate: searchParams.get('toDate') ? new Date(searchParams.get('toDate')!) : undefined,
      hasMedia: parseBoolean(searchParams.get('hasMedia')),
      sortBy: parseSortBy(searchParams.get('sortBy')),
      limit: parseNumber(searchParams.get('limit')) ?? 20,
      offset: parseNumber(searchParams.get('offset')) ?? 0,
    };

    const searchResult = await runAdvancedSearch(type, filters, session.user.id);
    return NextResponse.json({
      success: true,
      ...searchResult,
    });
  } catch (error) {
    console.error('Advanced search GET error:', error);
    return NextResponse.json(
      { error: 'Failed to perform advanced search' },
      { status: 500 }
    );
  }
}