import { ComposeInput, EmailTone, RecipientRole } from '../types/email';

export interface GeneratedEmailResult {
  subject: string;
  body: string;
  generatorLabel: string;
}

const GREETINGS: Record<RecipientRole, Record<EmailTone, string[]>> = {
  Professor: {
    Formal: ['Dear Professor [Last Name],', 'Respected Professor [Last Name],'],
    Polite: ['Dear Professor [Last Name],', 'Hello Professor [Last Name],'],
    Professional: ['Dear Professor [Last Name],', 'Good day Professor [Last Name],'],
    Friendly: ['Hi Professor [Last Name],', 'Hello Professor [Last Name],'],
    Persuasive: ['Dear Professor [Last Name],', 'Respected Professor [Last Name],'],
  },
  HOD: {
    Formal: ['Dear Dr. [Last Name],', 'Respected Head of Department,'],
    Polite: ['Dear Dr. [Last Name],', 'Respected Sir/Madam,'],
    Professional: ['Dear Dr. [Last Name],', 'Dear Head of Department,'],
    Friendly: ['Hello Dr. [Last Name],', 'Dear Dr. [Last Name],'],
    Persuasive: ['Dear Dr. [Last Name],', 'Respected Head of Department,'],
  },
  'College Administration': {
    Formal: ['Dear Admissions & Academic Office,', 'To the Office of College Administration,'],
    Polite: ['Dear College Administration Team,', 'Hello Administration Office,'],
    Professional: ['Dear College Administration,', 'Dear Student Services Team,'],
    Friendly: ['Hello College Administration Team,', 'Hi Student Services Team,'],
    Persuasive: ['Dear College Administration,', 'Respected Administrative Committee,'],
  },
  'Club Coordinator': {
    Formal: ['Dear [Coordinator Name],', 'Dear Club Coordinator,'],
    Polite: ['Hello [Coordinator Name],', 'Dear [Coordinator Name],'],
    Professional: ['Hi [Coordinator Name],', 'Dear [Coordinator Name],'],
    Friendly: ['Hi [Coordinator Name],', 'Hey [Coordinator Name],'],
    Persuasive: ['Dear [Coordinator Name],', 'Hello [Coordinator Name],'],
  },
  Classmate: {
    Formal: ['Dear [Name],', 'Hello [Name],'],
    Polite: ['Hi [Name],', 'Hello [Name],'],
    Professional: ['Hi [Name],', 'Hello [Name],'],
    Friendly: ['Hey [Name],', 'Hi [Name],'],
    Persuasive: ['Hi [Name],', 'Hey [Name],'],
  },
  Other: {
    Formal: ['Dear [Recipient Name],', 'Dear Sir/Madam,'],
    Polite: ['Dear [Recipient Name],', 'Hello [Recipient Name],'],
    Professional: ['Dear [Recipient Name],', 'Hello [Recipient Name],'],
    Friendly: ['Hi [Recipient Name],', 'Hello [Recipient Name],'],
    Persuasive: ['Dear [Recipient Name],', 'Hello [Recipient Name],'],
  },
};

const OPENERS: Record<EmailTone, string[]> = {
  Formal: [
    'I hope this message finds you well. I am writing to formally reach out regarding the following matter:',
    'I trust you are doing well. I am contacting you formally with respect to the following request:',
  ],
  Polite: [
    'I hope you are having a pleasant week. I wanted to kindly reach out regarding the following:',
    'I hope this email finds you well. I would greatly appreciate a moment of your time regarding this matter:',
  ],
  Professional: [
    'I hope your week is going smoothly. I am reaching out to coordinate on the following matter:',
    'Thank you for your time. I am writing to follow up and share clear details regarding the following:',
  ],
  Friendly: [
    'Hope you are having a great week! I wanted to touch base with you about something quick:',
    'Hope everything has been going well on your end. Reaching out to check in regarding the following:',
  ],
  Persuasive: [
    'I hope this message finds you well. I am writing to share a proposal that I believe will add real value to our campus community:',
    'Thank you for taking a moment to read this. I would like to present a clear request and outline why your support would make a meaningful impact:',
  ],
};

const CLOSING_CALLS: Record<RecipientRole, Record<EmailTone, string[]>> = {
  Professor: {
    Formal: [
      'I would sincerely appreciate your guidance and confirmation at your earliest convenience. Please let me know if any additional documentation is required.',
      'Thank you very much for your time and consideration. I remain available during your office hours should you wish to discuss this further.',
    ],
    Polite: [
      'Thank you so much for taking the time to consider this request. Please let me know if there is anything else I should provide.',
      'I truly appreciate your understanding and support. I would be happy to meet briefly during office hours if helpful.',
    ],
    Professional: [
      'Please let me know if this works on your end or if you need any further details from me. I appreciate your guidance.',
      'Thank you for reviewing this. I am happy to adjust or provide supporting information as needed.',
    ],
    Friendly: [
      'Thanks so much for your help and time! Let me know what works best for you.',
      'Really appreciate your support on this—happy to chat briefly after class if that is easier.',
    ],
    Persuasive: [
      'Your support here would allow me to deliver my strongest work and stay fully aligned with course expectations. Thank you for considering this request.',
      'I am committed to following through promptly on every requirement and would be grateful for your approval.',
    ],
  },
  HOD: {
    Formal: [
      'I respectfully request your review and approval on this matter. Please advise if a formal signed application or brief meeting is needed.',
      'Thank you for your continued leadership and time. I look forward to your guidance and response.',
    ],
    Polite: [
      'Thank you very much for considering this request. I would be grateful for your guidance and am happy to submit any supporting documents needed.',
      'I appreciate your time and support. Please let me know the best next step from the department office.',
    ],
    Professional: [
      'Please let me know if you require any additional details to review this request. I appreciate your prompt attention.',
      'Thank you for reviewing this proposal. I am available to meet at your convenience to walk through any specifics.',
    ],
    Friendly: [
      'Thank you so much for your time and support on this. Looking forward to hearing your thoughts!',
      'Really appreciate you taking a look at this—happy to stop by the department office if easier.',
    ],
    Persuasive: [
      'With your endorsement, this initiative will directly benefit students across the department while maintaining high academic standards. I would welcome the opportunity to discuss it briefly.',
      'Your approval will help us move forward smoothly and on schedule. Thank you for considering the positive impact this can have.',
    ],
  },
  'College Administration': {
    Formal: [
      'Please let me know if any supplementary forms, identification numbers, or verifications are required to process this request.',
      'Thank you for your assistance. I would appreciate confirmation once this request has been reviewed.',
    ],
    Polite: [
      'Thank you very much for your help with this. Please let me know if I should submit any additional paperwork.',
      'I truly appreciate your assistance and guidance on the right procedure to follow.',
    ],
    Professional: [
      'Please advise on the required next steps and expected timeline. I am happy to provide any supporting documents promptly.',
      'Thank you for coordinating this. Looking forward to your confirmation.',
    ],
    Friendly: [
      'Thanks a lot for your help! Let me know if there is any form I should fill out next.',
      'Appreciate your time and assistance—hope to hear back soon!',
    ],
    Persuasive: [
      'Timely processing of this request will ensure everything stays on track without academic disruption. Thank you in advance for your support.',
      'Your prompt assistance here will make a substantial difference in keeping our schedule aligned with university deadlines.',
    ],
  },
  'Club Coordinator': {
    Formal: [
      'Please let me know if this aligns with the campus activities calendar and whether any further approvals are required.',
      'Thank you for your coordination and support. I look forward to your confirmation.',
    ],
    Polite: [
      'Thank you so much for helping coordinate this! Please let me know if you need any extra details from our team.',
      'I really appreciate your guidance and would be happy to adjust any logistics to fit campus guidelines.',
    ],
    Professional: [
      'Let me know if you would like to review the full schedule or run-of-show. Happy to hop on a quick call or meet on campus.',
      'Please confirm if these logistics work on your end so we can finalize preparations.',
    ],
    Friendly: [
      'Thanks a ton for helping make this happen! Let me know what you think and if you want to meet up to finalize details.',
      'Appreciate all your help—excited to get this moving with you!',
    ],
    Persuasive: [
      'With strong student interest already building, confirming this early will help us host a memorable, well-organized campus event. We would love your support.',
      'Partnering on this will boost campus engagement and showcase our student community. Let us know if we have the green light to proceed.',
    ],
  },
  Classmate: {
    Formal: [
      'Please let me know your availability so we can coordinate accordingly. Thank you for your cooperation.',
      'I appreciate your prompt reply so we can keep our coursework on track.',
    ],
    Polite: [
      'Thanks so much for your help! Let me know whenever you get a chance to reply.',
      'Really appreciate you taking a look—no rush, just whenever works for you.',
    ],
    Professional: [
      'Let me know what times work best for you this week so we can align and wrap this up cleanly.',
      'Please share your thoughts when you have a moment so we can stay ahead of the deadline.',
    ],
    Friendly: [
      'Let me know what works for you! Happy to grab coffee or jump on a quick call to sort it out.',
      'Thanks a bunch—just reply whenever you are free and we will figure out the rest.',
    ],
    Persuasive: [
      'Getting a head start on this together will save us a lot of stress before the deadline. Let me know if you are in!',
      'If we divide this early, we can polish the final submission well ahead of time. What do you think?',
    ],
  },
  Other: {
    Formal: [
      'Thank you for your time and consideration. Please let me know if you require any additional information.',
      'I look forward to your response at your earliest convenience.',
    ],
    Polite: [
      'Thank you very much for taking the time to read this. I look forward to hearing from you.',
      'I genuinely appreciate your time and assistance.',
    ],
    Professional: [
      'Please let me know a convenient time to connect or if I can provide any further context.',
      'Thank you for your attention. Looking forward to your reply.',
    ],
    Friendly: [
      'Thanks so much for your time—looking forward to hearing back from you!',
      'Really appreciate your help and hope to connect soon.',
    ],
    Persuasive: [
      'I believe this represents a strong opportunity for mutual benefit and would welcome the chance to discuss it further.',
      'Thank you for considering this proposal—I would be glad to share next steps at your convenience.',
    ],
  },
};

const SIGN_OFFS: Record<EmailTone, string[]> = {
  Formal: ['Sincerely,', 'Respectfully,'],
  Polite: ['Warm regards,', 'Kind regards,'],
  Professional: ['Best regards,', 'Kind regards,'],
  Friendly: ['Best,', 'Thanks again,'],
  Persuasive: ['Best regards,', 'With appreciation,'],
};

const ROLE_SIGNATURE_HINT: Record<RecipientRole, string> = {
  Professor: '[Your Full Name]\n[Student ID / Course & Section]\n[Department]',
  HOD: '[Your Full Name]\n[Student ID / Program & Year]\n[Department]',
  'College Administration': '[Your Full Name]\n[Student ID]\n[Program & Contact Number]',
  'Club Coordinator': '[Your Full Name]\n[Role / Club Name]\n[Contact Number]',
  Classmate: '[Your Name]',
  Other: '[Your Full Name]\n[Role / University Affiliation]',
};

function cleanSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function buildSubjectLine(
  purpose: string,
  recipientRole: RecipientRole,
  tone: EmailTone,
  variantIndex: number
): string {
  const normalized = purpose.trim().replace(/\s+/g, ' ');
  const firstClause = normalized.split(/[.!?\n]/)[0].trim();

  // Strip common leading filler phrases for a crisp subject line
  const stripped = firstClause
    .replace(
      /^(i want to|i would like to|i am writing to|i need to|writing to|need to|want to|requesting to|asking to|please)\s+/i,
      ''
    )
    .trim();

  const words = (stripped || firstClause).split(' ').slice(0, 9).join(' ');
  const formattedCore = words.charAt(0).toUpperCase() + words.slice(1).replace(/[,;:]$/, '');

  const prefixesByRole: Record<RecipientRole, string[]> = {
    Professor: ['[Course Code] ', 'Request Regarding: '],
    HOD: ['Department Request: ', 'Regarding: '],
    'College Administration': ['Student Request — ', 'Administrative Inquiry: '],
    'Club Coordinator': ['Campus Event Coordination: ', 'Club Update — '],
    Classmate:
      tone === 'Friendly'
        ? ['Quick Question: ', 'Checking In: ']
        : ['Coordination: ', 'Follow-Up: '],
    Other: ['Inquiry: ', 'Regarding: '],
  };

  const prefix = prefixesByRole[recipientRole][variantIndex % 2];
  const combined = `${prefix}${formattedCore}`;
  return combined.length > 78 ? `${combined.slice(0, 75).trim()}...` : combined;
}

function parseKeyPoints(keyPoints: string): string[] {
  if (!keyPoints.trim()) return [];
  return keyPoints
    .split(/\n|;/)
    .map((item) => item.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

/**
 * Frontend-only demo generator.
 * Produces structured, context-aware campus email drafts purely on the client
 * without connecting to Gemini or any external backend service.
 */
export function generateDemoEmail(
  input: ComposeInput,
  senderName?: string,
  variantIndex = 0
): GeneratedEmailResult {
  const { recipientRole, purpose, tone, keyPoints } = input;
  const idx = variantIndex % 2;

  const greeting = GREETINGS[recipientRole][tone][idx];
  const opener = OPENERS[tone][idx];
  const closingCall = CLOSING_CALLS[recipientRole][tone][idx];
  const signOff = SIGN_OFFS[tone][idx];
  const purposeSentence = cleanSentence(purpose);
  const parsedPoints = parseKeyPoints(keyPoints);

  const bodySections: string[] = [greeting, `${opener} ${purposeSentence}`];

  if (parsedPoints.length > 0) {
    const leadIn =
      tone === 'Friendly'
        ? 'Here are a few helpful details:'
        : 'For your reference, here are the key details:';
    const bulletBlock = parsedPoints.map((point) => `- ${cleanSentence(point)}`).join('\n');
    bodySections.push(`${leadIn}\n${bulletBlock}`);
  } else if (variantIndex % 2 === 1) {
    bodySections.push(
      'I have aimed to keep this brief and clear, and I am glad to share any supporting dates, documents, or context you might need.'
    );
  }

  bodySections.push(closingCall);

  const signature = senderName
    ? ROLE_SIGNATURE_HINT[recipientRole]
        .replace('[Your Full Name]', senderName)
        .replace('[Your Name]', senderName.split(' ')[0])
    : ROLE_SIGNATURE_HINT[recipientRole];

  bodySections.push(`${signOff}\n${signature}`);

  return {
    subject: buildSubjectLine(purpose, recipientRole, tone, variantIndex),
    body: bodySections.join('\n\n'),
    generatorLabel: 'Frontend Demo Generator',
  };
}
