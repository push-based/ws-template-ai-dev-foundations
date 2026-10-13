/**
 * Stands in for the DevConf CFP system, where speakers submit talks and the program committee
 * records its decisions. The real one is a hosted service with a login and a REST API, and its data
 * never sits in your repo. This file is only the workshop's seed data: exercise 01's MCP tool reads
 * it directly, and exercise 02's `pnpm cfp:api` serves it over HTTP. In real life `listSubmissions()` would be:
 *
 *   const res = await fetch('https://cfp.devconf.example/api/submissions', {
 *     headers: { Authorization: `Bearer ${process.env.CFP_TOKEN}` },
 *   });
 *   return res.json();
 *
 * Here it returns canned submissions after a short delay. Dates are relative to today, so
 * "accepted this week" means the same thing whenever you run the workshop.
 */

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

export const submissions = [
  {
    id: 'cfp-1041',
    title: 'Async Validators Without Tears',
    abstract:
      'Debounced, cancellable async validation with Signal Forms: validateHttp, pending states, and the race conditions that only show up in production.',
    track: 'forms',
    level: 'intermediate',
    durationMin: 45,
    tags: ['forms', 'validation'],
    speaker: {
      name: 'Chen Wei',
      email: 'chen.wei@formation.example',
      company: 'Formation',
      bio: 'Forms, accessibility, and the art of not rewriting your whole codebase.',
    },
    submittedAt: daysAgo(58),
    decision: 'accepted',
    decidedAt: daysAgo(2),
    reviews: [
      { reviewer: 'Marek (committee)', score: 5, comment: 'Exactly the talk people ask us for every year.' },
      { reviewer: 'Julia (committee)', score: 4, comment: 'Ask Chen to cut the RxJS history part.' },
    ],
    internalNotes: 'Needs a hotel for 2 nights.',
  },
  {
    id: 'cfp-1047',
    title: 'Signals in Libraries',
    abstract:
      'What changes when your library exposes signals instead of observables: public API design, interop helpers, and keeping consumers on older Angular versions working.',
    track: 'core',
    level: 'advanced',
    durationMin: 30,
    tags: ['signals', 'libraries'],
    speaker: {
      name: 'Ada Kowalski',
      email: 'ada@reactivelabs.example',
      company: 'Reactive Labs',
      bio: 'Core-team-adjacent engineer focused on the reactive graph and change detection.',
    },
    submittedAt: daysAgo(51),
    decision: 'accepted',
    decidedAt: daysAgo(3),
    reviews: [{ reviewer: 'Marek (committee)', score: 4, comment: 'Solid, but overlaps a bit with the keynote.' }],
    internalNotes: '',
  },
  {
    id: 'cfp-1052',
    title: 'Accessible Forms by Default',
    abstract:
      'Labels, errors and focus management that work for every user without extra effort from the team, built into the form layer instead of patched on per screen.',
    track: 'forms',
    level: 'beginner',
    durationMin: 30,
    tags: ['forms', 'accessibility'],
    speaker: {
      name: 'Dana Lis',
      email: 'dana.lis@formbox.example',
      company: 'Formbox',
      bio: 'Dana builds form tooling at Formbox and maintains an accessibility linter.',
    },
    submittedAt: daysAgo(44),
    decision: 'accepted',
    decidedAt: daysAgo(1),
    reviews: [{ reviewer: 'Julia (committee)', score: 5, comment: 'First-time speaker, pair with a mentor for the dry run.' }],
    internalNotes: 'Travel budget approved: 1 night.',
  },
  {
    id: 'cfp-1044',
    title: 'Rewriting Angular in Rust',
    abstract: 'A weekend experiment that got out of hand.',
    track: 'performance',
    level: 'advanced',
    durationMin: 60,
    tags: ['rust', 'performance'],
    speaker: { name: 'Piotr Zając', email: 'piotr@oxide.example', company: 'Oxide Tools', bio: 'Compiles things for fun.' },
    submittedAt: daysAgo(40),
    decision: 'rejected',
    decidedAt: daysAgo(2),
    reviews: [{ reviewer: 'Marek (committee)', score: 2, comment: 'Fun, but not about Angular apps people ship.' }],
    internalNotes: 'Suggest a lightning talk instead.',
  },
  {
    id: 'cfp-1055',
    title: 'Micro Frontends for Everyone',
    abstract: 'Module federation, shared state and the organisational chart you need before any of it.',
    track: 'core',
    level: 'intermediate',
    durationMin: 45,
    tags: ['architecture'],
    speaker: {
      name: 'Marta Wiśniewska',
      email: 'marta@bigcorp.example',
      company: 'BigCorp',
      bio: 'Splits monoliths, then glues them back together.',
    },
    submittedAt: daysAgo(12),
    decision: null,
    decidedAt: null,
    reviews: [],
    internalNotes: 'Waiting for a second review.',
  },
  {
    id: 'cfp-0988',
    title: 'Signal Forms From Scratch',
    abstract: 'Signal Forms From Scratch. A practical, example-driven session covering the forms concerns of modern Angular.',
    track: 'forms',
    level: 'intermediate',
    durationMin: 45,
    tags: ['forms', 'signals'],
    speaker: {
      name: 'Chen Wei',
      email: 'chen.wei@formation.example',
      company: 'Formation',
      bio: 'Forms, accessibility, and the art of not rewriting your whole codebase.',
    },
    submittedAt: daysAgo(90),
    decision: 'accepted',
    decidedAt: daysAgo(40),
    reviews: [{ reviewer: 'Julia (committee)', score: 5, comment: 'Yes.' }],
    internalNotes: 'Already on the schedule (t5).',
  },
  {
    id: 'cfp-0991',
    title: 'Zoneless in Production',
    abstract: 'Zoneless in Production. A practical, example-driven session covering the performance concerns of modern Angular.',
    track: 'performance',
    level: 'advanced',
    durationMin: 45,
    tags: ['zoneless', 'performance'],
    speaker: {
      name: 'Dana Portis',
      email: 'dana@zonezero.example',
      company: 'ZoneZero',
      bio: 'Zoneless evangelist. Profiles apps for a living.',
    },
    submittedAt: daysAgo(88),
    decision: 'accepted',
    decidedAt: daysAgo(45),
    reviews: [{ reviewer: 'Marek (committee)', score: 4, comment: 'Good war stories.' }],
    internalNotes: 'Already on the schedule (t8).',
  },
];

export const cfp = {
  /** Every submission, like `GET /api/submissions`: all decisions, all fields. */
  async listSubmissions() {
    await new Promise((resolve) => setTimeout(resolve, 100));
    return structuredClone(submissions);
  },
};
