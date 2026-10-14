import type { ResultStatus, Sex } from '@lagoon/router';

export const copy = {
  siteName: 'Lagoon CMS',
  skipToContent: 'Skip to main content',
  theme: {
    legend: 'Theme',
    light: 'Light',
    dark: 'Dark',
    highContrast: 'High contrast',
  },
  home: {
    eyebrow: 'Organizer tools',
    intro:
      'Placeholder page. The schedule editor and the other organizer tools arrive in later slices.',
    demoNotice: 'Demo only. This is not a timing or safety system.',
  },
  editor: {
    pageTitle: 'Entrants and results',
    intro: 'Edit entrants and results for one course, then save each row.',
    signIn: {
      hint: 'Sign in with the organizer account to edit entrants and results.',
      button: 'Sign in',
      denied: 'This account is not on the organizer list.',
      failed: 'Sign-in did not complete. Try again.',
      ended: 'Your session ended. Sign in again.',
    },
    signedInAs: (login: string) => `Signed in as ${login}`,
    signOut: 'Sign out',
    forbidden: 'Your role may not use the editor.',
    course: 'Course',
    loading: 'Loading the lists…',
    loadFailed: 'The lists could not be loaded.',
    fieldLabel: (field: string, bib: number) => `${field}, bib ${bib}`,
    entrants: {
      caption: 'Entrants',
      headers: {
        bib: 'Bib',
        name: 'Name',
        sex: 'Sex',
        age: 'Age',
        course: 'Course',
        actions: 'Actions',
      },
      empty: 'No entrants in this course.',
    },
    results: {
      caption: 'Results',
      headers: {
        bib: 'Bib',
        name: 'Name',
        status: 'Status',
        finishSeconds: 'Finish time (seconds)',
        actions: 'Actions',
      },
      empty: 'No results in this course.',
    },
    row: {
      unsaved: 'Unsaved',
      save: 'Save',
      saving: 'Saving…',
      revert: 'Revert',
      saveFailed: 'Could not save this row.',
    },
    sex: { women: 'Women', men: 'Men' } satisfies Record<Sex, string>,
    status: {
      finished: 'Finished',
      DNF: 'Did not finish',
      DNS: 'Did not start',
      DSQ: 'Disqualified',
      OTL: 'Over the time limit',
    } satisfies Record<ResultStatus, string>,
  },
} as const;
