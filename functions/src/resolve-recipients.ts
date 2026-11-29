export type AudienceRule =
  | { join: 'and' | 'or'; kind: 'activeChild' | 'missingSignedIntake' }
  | { join: 'and' | 'or'; kind: 'lesson'; date: string; instructorIds: string[] }
  | { join: 'and' | 'or'; kind: 'missingReferral'; fundId: string };

export type AudienceChild = {
  parentUid: string | null;
  active: boolean;
  hasSignedIntake: boolean;
  fundId: string | null;
  hasActiveSeriesMissingReferral: boolean;
  occurrences: { date: string; instructorId: string; cancelled: boolean }[];
};

function matches(child: AudienceChild, rule: AudienceRule): boolean {
  switch (rule.kind) {
    case 'activeChild': return child.active;
    case 'missingSignedIntake': return !child.hasSignedIntake;
    case 'missingReferral': return child.fundId === rule.fundId && child.hasActiveSeriesMissingReferral;
    case 'lesson':
      return child.occurrences.some(lesson => !lesson.cancelled &&
        lesson.date === rule.date && rule.instructorIds.includes(lesson.instructorId));
  }
}

export function resolveRecipientUids(children: AudienceChild[], rules: AudienceRule[]): string[] {
  if (!rules.length) return [];
  const groups: AudienceRule[][] = [];
  for (const rule of rules) {
    if (!groups.length || rule.join === 'or') groups.push([]);
    groups[groups.length - 1].push(rule);
  }
  const recipients = new Set<string>();
  for (const child of children) {
    if (child.parentUid && groups.some(group => group.every(rule => matches(child, rule)))) {
      recipients.add(child.parentUid);
    }
  }
  return [...recipients];
}
