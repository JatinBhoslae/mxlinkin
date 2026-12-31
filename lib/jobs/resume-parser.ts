// Resume Parser Library
export interface ParsedResume {
  personalInfo: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
  };
  summary?: string;
  experience: Array<{
    title: string;
    company: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    current?: boolean;
    description?: string;
  }>;
  education: Array<{
    school: string;
    degree?: string;
    field?: string;
    startDate?: string;
    endDate?: string;
    gpa?: string;
  }>;
  skills: string[];
  certifications: Array<{
    name: string;
    issuer?: string;
    date?: string;
  }>;
  languages: Array<{
    language: string;
    proficiency?: string;
  }>;
}

export async function parseResume(fileContent: string, fileType: 'pdf' | 'docx' | 'txt'): Promise<ParsedResume> {
  // For PDF/DOCX, this would normally use pdf-parse or mammoth
  // For now, implementing basic text parsing
  const text = fileContent;
  
  const resume: ParsedResume = {
    personalInfo: {},
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    languages: [],
  };

  // Extract email
  const emailMatch = text.match(/[\w\.\-]+@[\w\-]+\.[\w\.\-]+/);
  if (emailMatch) {
    resume.personalInfo.email = emailMatch[0];
  }

  // Extract phone
  const phoneMatch = text.match(/(\+?\d{1,3}[\s\-]?)?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{4}/);
  if (phoneMatch) {
    resume.personalInfo.phone = phoneMatch[0];
  }

  // Extract MXLinkin
  const linkedinMatch = text.match(/mxlinkin\.com\/in\/[\w\-]+/);
  if (linkedinMatch) {
    resume.personalInfo.linkedin = `https://${linkedinMatch[0]}`;
  }

  // Extract experience section
  const experienceSection = extractSection(text, ['experience', 'work history', 'employment']);
  if (experienceSection) {
    resume.experience = parseExperience(experienceSection);
  }

  // Extract education section
  const educationSection = extractSection(text, ['education', 'academic background']);
  if (educationSection) {
    resume.education = parseEducation(educationSection);
  }

  // Extract skills
  const skillsSection = extractSection(text, ['skills', 'technical skills', 'competencies']);
  if (skillsSection) {
    resume.skills = parseSkills(skillsSection);
  }

  // Extract certifications
  const certsSection = extractSection(text, ['certifications', 'certificates', 'licenses']);
  if (certsSection) {
    resume.certifications = parseCertifications(certsSection);
  }

  return resume;
}

function extractSection(text: string, headers: string[]): string | null {
  const lines = text.split('\n');
  let sectionStart = -1;
  let sectionEnd = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase().trim();
    
    if (sectionStart === -1 && headers.some(h => line.includes(h))) {
      sectionStart = i + 1;
    } else if (sectionStart !== -1 && isNewSection(line)) {
      sectionEnd = i;
      break;
    }
  }

  if (sectionStart === -1) return null;
  return lines.slice(sectionStart, sectionEnd).join('\n');
}

function isNewSection(line: string): boolean {
  const sectionHeaders = [
    'experience', 'education', 'skills', 'certifications', 'projects',
    'awards', 'publications', 'volunteer', 'languages', 'summary', 'objective'
  ];
  return sectionHeaders.some(h => line === h || line === h + ':');
}

function parseExperience(section: string): ParsedResume['experience'] {
  const experiences: ParsedResume['experience'] = [];
  const lines = section.split('\n').filter(l => l.trim());

  let current: any = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Date pattern (e.g., "Jan 2020 - Present", "2019 - 2021")
    const dateMatch = trimmed.match(/(\w+\s+)?\d{4}\s*[-–]\s*(present|current|\w+\s+\d{4})/i);
    
    if (dateMatch && current) {
      const [start, end] = dateMatch[0].split(/[-–]/);
      current.startDate = start.trim();
      current.endDate = end.trim().toLowerCase();
      current.current = /present|current/i.test(current.endDate);
    } else if (trimmed.length > 3 && !trimmed.startsWith('-') && !trimmed.startsWith('•')) {
      if (current) {
        experiences.push(current);
      }
      current = {
        title: trimmed,
        company: '',
        description: '',
      };
    } else if (current && trimmed) {
      if (!current.company) {
        current.company = trimmed;
      } else {
        current.description += (current.description ? ' ' : '') + trimmed;
      }
    }
  }

  if (current) {
    experiences.push(current);
  }

  return experiences;
}

function parseEducation(section: string): ParsedResume['education'] {
  const education: ParsedResume['education'] = [];
  const lines = section.split('\n').filter(l => l.trim());

  let current: any = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (/university|college|school|institute/i.test(trimmed) || (!current && trimmed.length > 3)) {
      if (current) {
        education.push(current);
      }
      current = {
        school: trimmed,
        degree: '',
        field: '',
      };
    } else if (current && trimmed) {
      if (/bachelor|master|phd|b\.s\.|m\.s\.|b\.a\.|m\.a\./i.test(trimmed)) {
        current.degree = trimmed;
      } else if (!current.field) {
        current.field = trimmed;
      }
    }
  }

  if (current) {
    education.push(current);
  }

  return education;
}

function parseSkills(section: string): string[] {
  const skills: string[] = [];
  const text = section.replace(/[•\-\*]/g, ',');
  const items = text.split(/[,\n]/).map(s => s.trim()).filter(Boolean);

  for (const item of items) {
    if (item.length > 1 && item.length < 50) {
      skills.push(item);
    }
  }

  return skills;
}

function parseCertifications(section: string): ParsedResume['certifications'] {
  const certifications: ParsedResume['certifications'] = [];
  const lines = section.split('\n').filter(l => l.trim());

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 3) {
      certifications.push({
        name: trimmed,
      });
    }
  }

  return certifications;
}
