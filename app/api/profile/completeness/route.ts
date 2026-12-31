// Profile Completeness Meter
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    include: {
      experiences: true,
      educations: true,
      skills: true
    }
  });

  if (!profile) {
    return NextResponse.json({ 
      completeness: 0,
      sections: {}
    });
  }

  const sections = {
    photo: { complete: !!profile.photoUrl, weight: 10 },
    headline: { complete: !!profile.headline, weight: 10 },
    pronouns: { complete: !!profile.pronouns, weight: 5 },
    about: { complete: !!profile.about && profile.about.length > 50, weight: 15 },
    location: { complete: !!profile.location, weight: 5 },
    industry: { complete: !!profile.industry, weight: 5 },
    contact: {
      complete: Boolean(profile.contactEmail || profile.contactPhone || profile.website),
      weight: 10,
    },
    experience: { complete: profile.experiences.length > 0, weight: 20 },
    education: { complete: profile.educations.length > 0, weight: 15 },
    skills: { complete: profile.skills.length >= 3, weight: 15 },
    customUrl: { complete: !!profile.customUrl, weight: 10 }
  };

  let totalWeight = 0;
  let completedWeight = 0;

  Object.values(sections).forEach(section => {
    totalWeight += section.weight;
    if (section.complete) {
      completedWeight += section.weight;
    }
  });

  const completeness = Math.round((completedWeight / totalWeight) * 100);

  // Suggestions for improvement
  const suggestions = [];
  if (!sections.photo.complete) suggestions.push('Add a profile photo');
  if (!sections.headline.complete) suggestions.push('Add a professional headline');
  if (!sections.pronouns.complete) suggestions.push('Add your pronouns');
  if (!sections.about.complete) suggestions.push('Write a compelling About section');
  if (!sections.location.complete) suggestions.push('Add your location');
  if (!sections.industry.complete) suggestions.push('Add your industry');
  if (!sections.contact.complete) suggestions.push('Add contact details (email, phone, or website)');
  if (!sections.experience.complete) suggestions.push('Add your work experience');
  if (!sections.education.complete) suggestions.push('Add your education');
  if (!sections.skills.complete) suggestions.push('Add at least 3 skills');
  if (!sections.customUrl.complete) suggestions.push('Create a custom profile URL');

  return NextResponse.json({
    completeness,
    sections,
    suggestions
  });
}
