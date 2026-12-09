import { ComposePreset, EmailDraft, WritingTip } from '../types/email';

export function createInitialDemoDrafts(): EmailDraft[] {
  const now = Date.now();
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  return [
    {
      id: 'demo-draft-1',
      subject: '[CS 304] Request for 48-Hour Lab Report Extension',
      recipientRole: 'Professor',
      tone: 'Polite',
      purpose:
        'Request a 48-hour extension on the upcoming Operating Systems lab report due to representing the university at an inter-collegiate hackathon.',
      keyPoints:
        'Course: CS 304 Section B\nOriginal deadline: Friday, 11:59 PM\nProposed submission: Sunday, 11:59 PM\nAll lab code is already pushed to the repository',
      body: `Dear Professor Verma,

I hope you are having a pleasant week. I wanted to kindly reach out regarding a brief extension for the upcoming CS 304 Lab Report 4. I have been selected to represent our university at the Regional Inter-Collegiate Hackathon this Thursday and Friday, which overlaps with the final submission window.

For your reference, here are the key details:
- Course: CS 304 (Operating Systems), Section B.
- Original deadline: Friday at 11:59 PM.
- Proposed submission: Sunday at 11:59 PM.
- All implementation code and test logs are already complete and pushed to the class repository.

Thank you so much for taking the time to consider this request. Please let me know if I should share the official participation letter from the Student Activities Office.

Warm regards,
Aarav Sharma
Student ID: 2024CS048
Department of Computer Science`,
      updatedAt: new Date(now - 2 * hour).toISOString(),
      isDemo: true,
      isSaved: true,
    },
    {
      id: 'demo-draft-2',
      subject: 'Campus Event Coordination: Auditorium Booking for Annual Design Summit',
      recipientRole: 'Club Coordinator',
      tone: 'Professional',
      purpose:
        'Confirm auditorium availability, audio-visual setup, and volunteer check-in timings for the Campus Design Society annual summit.',
      keyPoints:
        'Date: March 22, 10:00 AM – 4:00 PM\nVenue: Main Block Auditorium\nExpected attendance: 180 students\nNeed two wireless microphones and projector access',
      body: `Hi Priya,

I hope your week is going smoothly. I am reaching out to coordinate final logistics for the Campus Design Society Annual Summit and confirm our booking details with your office.

For your reference, here are the key details:
- Event date and time: March 22, 10:00 AM – 4:00 PM (setup starting at 8:30 AM).
- Requested venue: Main Block Auditorium.
- Expected attendance: Approximately 180 students and 3 guest speakers.
- AV requirements: Two wireless microphones, podium mic, and HDMI projector testing.

Please confirm if these logistics work on your end so our organizing team can finalize the volunteer roster and event signage.

Best regards,
Aarav Sharma
Events Lead, Campus Design Society`,
      updatedAt: new Date(now - 1 * day).toISOString(),
      isDemo: true,
      isSaved: true,
    },
    {
      id: 'demo-draft-3',
      subject: 'Department Request: Approval for Industry Mentorship Workshop Series',
      recipientRole: 'HOD',
      tone: 'Formal',
      purpose:
        'Seek department approval and faculty endorsement to host a three-part alumni mentorship workshop for third-year engineering students.',
      keyPoints:
        'Proposed dates: First three Saturdays of April\nSpeakers: 3 alumni engineers from product and research roles\nNo department budget required\nOpen to all third-year students',
      body: `Dear Dr. Nair,

I hope this message finds you well. I am writing to formally request your approval and department endorsement to organize a three-part Alumni Mentorship Workshop Series for third-year students next month.

For your reference, here are the key details:
- Proposed schedule: First three Saturdays of April, 11:00 AM – 12:30 PM in Seminar Hall 2.
- Speakers: Three department alumni currently working in systems engineering and applied research.
- Budget impact: Zero cost to the department; refreshments are sponsored by the Alumni Association.
- Eligibility: Open to all third-year students with prior registration.

I respectfully request your review and approval on this proposal. Please advise if a brief meeting or a printed event proposal would be helpful.

Sincerely,
Aarav Sharma
Student Coordinator, ACM Student Chapter
Department of Computer Science`,
      updatedAt: new Date(now - 3 * day).toISOString(),
      isDemo: true,
      isSaved: true,
    },
    {
      id: 'demo-draft-4',
      subject: 'Student Request — Bonafide Certificate for Summer Research Internship',
      recipientRole: 'College Administration',
      tone: 'Polite',
      purpose:
        'Request an official bonafide student certificate required for a summer undergraduate research internship application.',
      keyPoints:
        'Student ID: 2024CS048\nProgram: B.Tech Computer Science, Semester 6\nApplication deadline: March 28\nCan collect in person from Academic Block Room 104',
      body: `Dear College Administration Team,

I hope this email finds you well. I would greatly appreciate your assistance in issuing an official Bonafide Student Certificate required for my upcoming Summer Undergraduate Research Internship application.

For your reference, here are the key details:
- Full Name & Student ID: Aarav Sharma (2024CS048).
- Program: B.Tech Computer Science, Semester 6.
- Required by: March 28 to meet the host university submission deadline.
- Collection preference: Happy to collect the signed copy in person from Academic Block Room 104.

Thank you very much for your help with this. Please let me know if I need to submit a copy of my student ID card or fill out an additional verification form.

Kind regards,
Aarav Sharma
Student ID: 2024CS048`,
      updatedAt: new Date(now - 5 * day).toISOString(),
      isDemo: true,
      isSaved: true,
    },
  ];
}

export const COMPOSE_PRESETS: ComposePreset[] = [
  {
    id: 'preset-extension',
    title: 'Assignment extension request',
    recipientRole: 'Professor',
    tone: 'Polite',
    purpose:
      'Request a 2-day extension on the Data Structures assignment due to recovering from a medical appointment and wanting to submit thorough work.',
    keyPoints:
      'Course: CS 202 Section A\nOriginal due date: Thursday 11:59 PM\nProposed due date: Saturday 11:59 PM\nMedical note available upon request',
  },
  {
    id: 'preset-room-booking',
    title: 'Club room booking inquiry',
    recipientRole: 'Club Coordinator',
    tone: 'Professional',
    purpose:
      'Reserve Seminar Room 3B for our Robotics Club introductory soldering workshop and confirm safety equipment clearance.',
    keyPoints:
      'Date: Next Wednesday, 5:00 PM – 7:00 PM\nExpected turnout: 35 students\nFaculty advisor Dr. Mehta has approved supervision',
  },
  {
    id: 'preset-research',
    title: 'Undergraduate research inquiry',
    recipientRole: 'Professor',
    tone: 'Persuasive',
    purpose:
      'Express strong interest in joining the Human-Computer Interaction lab as a summer undergraduate research assistant.',
    keyPoints:
      'Completed CS 310 with an A grade\nExperience with React, Python, and usability testing\nAvailable 15 hours per week starting May',
  },
  {
    id: 'preset-group-sync',
    title: 'Group project sync',
    recipientRole: 'Classmate',
    tone: 'Friendly',
    purpose:
      'Coordinate our capstone presentation slide deck review before Friday so everyone feels comfortable with their section.',
    keyPoints:
      'Suggest meeting Thursday at 4:00 PM in the Library Study Room\nBring draft slides and speaker notes\nTarget 30-minute rehearsal',
  },
];

export const WRITING_TIPS: WritingTip[] = [
  {
    id: 'tip-subject-lines',
    number: '01',
    title: 'Writing professional subject lines',
    summary:
      'Faculty and administrators receive dozens of emails each day. A clear subject line lets them identify your course, role, and request before even opening the message.',
    guidance: [
      'Include your course code, club name, or student ID context in brackets when relevant.',
      'Keep it under 8–10 words and lead with the concrete topic rather than vague words like "Question" or "Urgent".',
      'Never leave the subject line blank or write your entire question in the subject field.',
    ],
    contextLabel: 'Emailing a Professor',
    avoidExample: 'Question about assignment pls read',
    betterExample: '[CS 204] Question Regarding Assignment 3 Submission Format',
  },
  {
    id: 'tip-greetings',
    number: '02',
    title: 'Choosing appropriate greetings',
    summary:
      'Your salutation sets the tone immediately. Default to formal academic titles unless the recipient has explicitly invited you to use their first name.',
    guidance: [
      'Use "Dear Professor [Last Name]," or "Dear Dr. [Last Name]," for faculty and department heads.',
      'For administrative offices where no single person is named, use "Dear Registrar Office," or "Dear Student Services Team,".',
      'Reserve "Hi [First Name]," for classmates, peer coordinators, or faculty who consistently sign off with their first name.',
    ],
    contextLabel: 'Salutation Choice',
    avoidExample: 'Hey prof, / Dear Mrs. Rao (when they hold a PhD)',
    betterExample: 'Dear Professor Rao, / Dear Dr. Rao,',
  },
  {
    id: 'tip-tone',
    number: '03',
    title: 'Maintaining the right email tone',
    summary:
      'Written text lacks facial expression and vocal warmth. Aim for respectful, direct, and appreciative phrasing that avoids sounding demanding or overly casual.',
    guidance: [
      'Frame requests around appreciation and clarity ("Would it be possible to...") rather than demands ("I need you to...").',
      'Avoid text-message abbreviations (u, pls, thx), excessive exclamation marks, or all-caps words.',
      'When persuading (e.g., sponsorship or lab roles), focus on concrete value and preparation rather than flattery.',
    ],
    contextLabel: 'Requesting an Exception',
    avoidExample: 'I missed class yesterday so can you send me the notes ASAP??',
    betterExample:
      'I missed yesterday’s lecture due to an illness and have reviewed the posted slides. Could I briefly check during office hours if any additional readings were announced?',
  },
  {
    id: 'tip-structure',
    number: '04',
    title: 'Structuring the email body',
    summary:
      'Busy readers scan emails in seconds. Organize every message into three crisp parts: purpose first, concise supporting details second, and a clear next step last.',
    guidance: [
      'State your main reason for writing within the first two sentences—do not bury the request at the bottom.',
      'Use short 2–3 line paragraphs or bullet points for dates, room numbers, course codes, and logistics.',
      'Check that every detail needed for a quick "yes" or "no" decision is included upfront.',
    ],
    contextLabel: 'Campus Event Logistics',
    avoidExample:
      'One long 12-line paragraph mixing event history, venue questions, AV needs, and speaker bios without breaks.',
    betterExample:
      '1-line purpose statement → 3 bullet points (Date/Time, Venue, AV Needs) → 1 clear confirmation request.',
  },
  {
    id: 'tip-closings',
    number: '05',
    title: 'Writing polite closing statements',
    summary:
      'A thoughtful closing thanks the reader for their time, clarifies the next step, and includes an informative signature so they do not have to look up who you are.',
    guidance: [
      'Match your sign-off to your tone: "Sincerely," or "Respectfully," for formal requests; "Best regards," or "Warm regards," for everyday campus emails.',
      'Include your full name, student ID (for professors/admin), course or club role, and department.',
      'Avoid passive-aggressive sign-offs like "Thanks in advance for doing this today."',
    ],
    contextLabel: 'Student Signature Block',
    avoidExample: 'Thanks, —Sent from my phone',
    betterExample: 'Warm regards,\nMaya Patel\nB.Tech ECE, Semester 5 (ID: 2024EC112)',
  },
  {
    id: 'tip-mistakes',
    number: '06',
    title: 'Common email mistakes to avoid',
    summary:
      'Most campus email mishaps happen when rushing before a deadline. A 30-second final check prevents awkward follow-ups and delays.',
    guidance: [
      'Always verify the recipient’s name spelling and title—misspelling a professor’s name makes a poor impression.',
      'If you mention an attachment ("Please find attached..."), attach the file before sending and use a clean filename like `MayaPatel_CS304_Report.pdf`.',
      'Re-read drafts aloud once to catch missing dates, contradictory times, or overly abrupt phrasing.',
    ],
    contextLabel: 'Pre-Send Checklist',
    avoidExample: 'Sending a draft with "[Course Code]" placeholders still unfilled or forgetting the attachment.',
    betterExample:
      'Replace every bracketed placeholder, verify dates/times, attach named files, and do a 20-second proofread.',
  },
];
