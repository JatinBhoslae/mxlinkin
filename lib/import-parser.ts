// CSV Contact Parser
export interface ParsedContact {
  email?: string;
  name?: string;
  company?: string;
  position?: string;
}

export function parseCSV(csvContent: string): ParsedContact[] {
  const lines = csvContent.split('\n').map(line => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const contacts: ParsedContact[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const contact: ParsedContact = {};

    headers.forEach((header, index) => {
      const value = values[index]?.trim();
      if (!value) return;

      if (header.includes('email') || header.includes('e-mail')) {
        contact.email = value;
      } else if (header.includes('name') || header.includes('full name') || header.includes('contact')) {
        contact.name = value;
      } else if (header.includes('company') || header.includes('organization')) {
        contact.company = value;
      } else if (header.includes('position') || header.includes('title') || header.includes('job')) {
        contact.position = value;
      }
    });

    if (contact.email || contact.name) {
      contacts.push(contact);
    }
  }

  return contacts;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current);
  return result;
}

// Gmail/Outlook Contact Parser
export interface OAuthContact {
  email: string;
  name?: string;
  company?: string;
  position?: string;
}

export async function fetchGoogleContacts(accessToken: string): Promise<OAuthContact[]> {
  const response = await fetch(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,organizations',
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch Google contacts');
  }

  const data = await response.json();
  const contacts: OAuthContact[] = [];

  for (const person of data.connections || []) {
    const email = person.emailAddresses?.[0]?.value;
    if (!email) continue;

    contacts.push({
      email,
      name: person.names?.[0]?.displayName,
      company: person.organizations?.[0]?.name,
      position: person.organizations?.[0]?.title,
    });
  }

  return contacts;
}

export async function fetchOutlookContacts(accessToken: string): Promise<OAuthContact[]> {
  const response = await fetch('https://graph.microsoft.com/v1.0/me/contacts', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch Outlook contacts');
  }

  const data = await response.json();
  const contacts: OAuthContact[] = [];

  for (const contact of data.value || []) {
    const email = contact.emailAddresses?.[0]?.address;
    if (!email) continue;

    contacts.push({
      email,
      name: contact.displayName,
      company: contact.companyName,
      position: contact.jobTitle,
    });
  }

  return contacts;
}
