function calculate(data: any, workbook: boolean) {
  const reference = data?.reference;

  if (
    !reference ||
    !Array.isArray(reference.paymentTypes) ||
    !Array.isArray(reference.paymentRules)
  ) {
    throw new Error(
      'חסרים סוגי התשלום והשיוכים בתשובת השרת',
    );
  }

  const warnings = new Set<string>();
  const people = new Map<string, any>();
  const slots = new Map<string, any>();
  const buckets = new Map<string, any>();

  const seen = new Set<string>();
  const lines: PayLine[] = [];
  const details: any[] = [];

  const instructors = new Map<string, string>(
    (reference.instructors ?? []).map((row: any) => [
      String(row.id),
      row.name,
    ]),
  );

  const externals = new Map<string, string>(
    (reference.externals ?? []).map((row: any) => [
      String(row.id),
      row.full_name,
    ]),
  );

  const types = new Map<string, any>(
    reference.paymentTypes.map((row: any) => [
      row.id,
      row,
    ]),
  );

  const time = (value: any): string =>
    String(value ?? '').slice(0, 5);

  const minute = (value: string): number => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const duration = (
    start: string,
    end: string,
  ): number => {
    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      !validTime.test(start) ||
      !validTime.test(end) ||
      end <= start
    ) {
      throw new Error(
        'נמצא שיעור או הפסקה עם שעות לא תקינות',
      );
    }

    return minute(end) - minute(start);
  };

  const clock = (minutes: number): string =>
    `${Math.floor(minutes / 60)}:${
      String(minutes % 60).padStart(2, '0')
    }`;

  const person = (
    id: string,
    name: string,
    external: boolean,
  ): any => {
    if (!people.has(id)) {
      people.set(id, {
        id,
        name,
        external,

        privateCount: 0,
        pairCount: 0,
        groupCount: 0,

        privateMinutes: 0,
        pairMinutes: 0,
        groupMinutes: 0,

        breakCount: 0,
        breakMinutes: 0,

        intakeCount: 0,
        intakeMinutes: 0,

        work: new Set<string>(),
        vacation: new Set<string>(),
        sick: new Set<string>(),
      });
    }

    return people.get(id);
  };

  const record = (
    payee: any,
    slot: any,
    ridingId: string | null,
    ridingName: string,
    childrenCount: number,
    isBreak: boolean,
  ): void => {
    const minutes = duration(slot.start, slot.end);

        const normalizeName = (value: any): string =>
      String(value ?? '')
        .trim()
        .replace(/\s+/g, '')
        .replace(/שלישייה/g, 'שלישיה')
        .replace(/רביעייה/g, 'רביעיה');

    const ridingTypesById = new Map<string, any>(
      (reference.ridingTypes ?? []).map((item: any) => [
        String(item.id),
        item,
      ]),
    );

    // מערבי מזוהה לפי סוג הרכיבה או לפי שיוך מפורש
    // לסוג התשלום "מערבי".
    const western = !isBreak && (
      (slot.rows ?? []).some((lesson: any) => {
        const ridingType = ridingTypesById.get(
          String(lesson.riding_type_id),
        );

        const description = [
          lesson.riding_type_name,
          lesson.riding_type_code,
          ridingType?.name,
          ridingType?.code,
        ].join(' ');

        return /מערבי|western/i.test(description);
      }) ||
      reference.paymentRules.some((rule: any) => {
        const mappedType = types.get(rule.payment_type_id);

        return (
          rule.is_active &&
          normalizeName(mappedType?.name) === 'מערבי' &&
          (slot.rows ?? []).some(
            (lesson: any) =>
              lesson.riding_type_id === rule.riding_type_id,
          ) &&
          childrenCount >= rule.min_participants &&
          childrenCount <= rule.max_participants
        );
      })
    );

    const categoryName =
      western
        ? 'מערבי'
        : isBreak || childrenCount <= 1
          ? 'פרטי'
          : childrenCount === 2
            ? 'זוגי'
            : childrenCount === 3
              ? 'שלישיה'
              : childrenCount === 4
                ? 'רביעיה'
                : 'קבוצה';

    const matchingTypes = [...types.values()].filter(
      (type: any) =>
        normalizeName(type.name) === categoryName,
    );

    // משתמשים במזהה הקיים כדי לשמור על התעריפים שהוגדרו.
    // אין בחירה שרירותית אם קיימים שני סוגים בשם זהה.
    const paymentType =
      matchingTypes.length === 1
        ? matchingTypes[0]
        : null;

    if (!paymentType) {
      warnings.add(
        `חסר שיוך חד־משמעי: ${ridingName}, ` +
        `${childrenCount} ילדים, ${payee.name}, ` +
        `${slot.date} ${slot.start}`,
      );
    }

    const candidates =
      payee.external || !paymentType
        ? []
        : (reference.rates ?? [])
            .filter(
              (row: any) =>
                row.instructor_id === slot.id &&
                row.payment_type_id === paymentType.id &&
                row.effective_from <= slot.date,
            )
            .sort((a: any, b: any) =>
              b.effective_from.localeCompare(a.effective_from),
            );
    const candidate = candidates[0];
    const ambiguous = candidate && candidate.effective_from === candidates[1]?.effective_from;
    const rate = !ambiguous && candidate?.hourly_agorot != null &&
      Number.isSafeInteger(Number(candidate.hourly_agorot)) ? candidate : null;

    if (!payee.external && paymentType && rate?.hourly_agorot == null) {
      warnings.add(
        `תעריף חסר או לא חד־משמעי: ${payee.name}, ` +
        `${paymentType.name}, ${slot.date}`,
      );
    }

    const label = paymentType?.name ?? 'ללא שיוך';

    const typeId =
      paymentType?.id ?? `missing:${ridingId}`;

    const key = JSON.stringify([
      payee.id,
      typeId,
      rate?.id ?? 'missing', rate?.effective_from, rate?.hourly_agorot,
    ]);

    if (!buckets.has(key)) {
      buckets.set(key, {
        personId: payee.id,
        name: payee.name,
        external: payee.external,
        typeId,
        label,

        hourly: rate ? Number(rate.hourly_agorot) : null,
        effective: rate?.effective_from ?? '',

        minutes: 0,

        missing:
          !paymentType ||
          (!payee.external && !rate),
      });
    }

    buckets.get(key).minutes += minutes;

    if (isBreak) {
      payee.breakCount++;
      payee.breakMinutes += minutes;
    } else {
      // הסיכום הישן נשמר; חישוב הכסף משתמש בסוג התשלום.
      const category =
        childrenCount === 1
          ? 'private'
          : childrenCount === 2
            ? 'pair'
            : 'group';

      payee[`${category}Count`]++;
      payee[`${category}Minutes`] += minutes;

      // אינטק הוא מידע נוסף בלבד, ללא כפל שעות.
      if (slot.intake) {
        payee.intakeCount++;
        payee.intakeMinutes += minutes;
      }
    }

    if (slot.active) {
      payee.work.add(slot.date);
    }

    const bucket = buckets.get(key);
    const amount = bucket.hourly == null || payee.external ? null :
      Math.round(bucket.minutes * bucket.hourly / 60) -
      Math.round((bucket.minutes - minutes) * bucket.hourly / 60);
    const cancelled = slot.rows?.some((r: any) => r.status === 'בוטל');
    lines.push({
      person: payee.name, date: slot.date, start: slot.start, end: slot.end, minutes,
      type: label, children: childrenCount, kind: isBreak ? 'הפסקה' : kinds(slot.rows),
      state: payee.external ? 'external' : amount == null ? 'review' : 'verified',
      eligible: true, rate: bucket.hourly, amount, effective: bucket.effective,
      reason: payee.external ? 'תשלום חיצוני' : !paymentType ? 'שיוך תשלום חסר או כפול' :
        amount == null ? 'תעריף חסר או לא חד־משמעי' : isBreak ? 'הפסקה מזכה' :
        cancelled ? 'כולל ביטול הורה המזכה בשכר' : 'שיעור מאושר או שהושלם'
    });
    if (workbook) details.push({
      'סכום משויך': amount == null ? 'לא זמין' : amount / 100,
      'סיבה': lines[lines.length - 1].reason,
      'תאריך': slot.date,
      'מדריך/מחליף': payee.name,
      'מדריך מקורי': instructors.get(slot.id) ?? slot.id,

      'סוג עובד':
        payee.external ? 'מחליף חיצוני' : 'מדריך',

      'סוג רכיבה': ridingName,
      'סוג תשלום': label,
      'מספר ילדים': childrenCount,

      'שעת התחלה': slot.start,
      'שעת סיום': slot.end,

      'משך': clock(minutes),
      'דקות': minutes,

      'האם אינטק': slot.intake ? 'כן' : 'לא',
      'סטטוס': slot.status ?? '',
    });
  };

  // מאחדים את ילדי המשבצת לפני חישוב שעות ושכר.
  for (const lesson of data.lessons ?? []) {
    const occurrence =
      `${lesson.lesson_id}|${lesson.lesson_date}`;

    if (seen.has(occurrence)) {
      throw new Error(
        `כפילות מופע שיעור: ${occurrence}`,
      );
    }

    seen.add(occurrence);

    const paid = qualifies(lesson);

    if (!paid) {
      continue;
    }

    const id = String(lesson.instructor_id ?? '');

    if (!id || !lesson.lesson_date) {
      throw new Error('חסר מדריך או תאריך בשיעור');
    }

    const start = time(lesson.start_time);
    const end = time(lesson.end_time);

    duration(start, end);

    const key = JSON.stringify([
      id,
      lesson.lesson_date,
      start,
      end,
    ]);

    if (!slots.has(key)) {
      slots.set(key, {
        id,
        date: lesson.lesson_date,
        start,
        end,
        rows: [],
      });
    }

    slots.get(key).rows.push(lesson);
  }

  const originalActivity = new Set<string>();

  for (const slot of slots.values()) {
    const rows = slot.rows;

    const ridingIds = new Set(
      rows.map((lesson: any) => lesson.riding_type_id),
    );

    const payees = new Set(
      rows.map(
        (lesson: any) =>
          lesson.external_id ?? 'original',
      ),
    );

    const ridingId =
  ridingIds.size === 1 && rows[0].riding_type_id
    ? rows[0].riding_type_id
    : null;

const ridingName = [
  ...new Set<string>(
    rows
      .map((lesson: any) =>
        String(lesson.riding_type_name ?? '').trim(),
      )
      .filter(Boolean),
  ),
].join(' / ') || 'סוג רכיבה חסר';

    if (payees.size !== 1) {
      throw new Error(
        `החלפה חלקית במשבצת: ${slot.date} ${slot.start}. ` +
        'יש לבדוק את שיוך כל הילדים',
      );
    }

    // משאירים גם את המדריך המקורי בסיכום, עם אפס
    // שעות אם כל שיעוריו הועברו למחליף.
    person(
      `instructor:${slot.id}`,
      instructors.get(slot.id) ?? slot.id,
      false,
    );

    const externalId = rows[0].external_id;

    if (
      externalId &&
      rows.some(
        (lesson: any) =>
          time(lesson.cover_start) !== slot.start ||
          time(lesson.cover_end) !== slot.end ||
          String(lesson.original_instructor_id) !== slot.id,
      )
    ) {
      throw new Error(
        'השיעור השתנה לאחר שיבוץ המחליף. נדרשת בדיקה',
      );
    }

    const payee = externalId
      ? person(
          `external:${externalId}`,
          externals.get(externalId) ?? 'מחליף חיצוני',
          true,
        )
      : people.get(`instructor:${slot.id}`);

    slot.active = rows.some(
      (lesson: any) =>
        lesson.status === 'אושר' ||
        lesson.status === 'הושלם',
    );

    slot.intake = rows.some(
      (lesson: any) =>
        String(lesson.payment_plan_name ?? '').trim() === 'אינטק',
    );

    slot.status = [
      ...new Set(rows.map((lesson: any) => lesson.status)),
    ].join(', ');

    if (!externalId && slot.active) {
      originalActivity.add(`${slot.id}|${slot.date}`);
    }

       const childKey = (lesson: any): string =>
      String(lesson.child_id ?? lesson.lesson_id);

    const isActiveLesson = (lesson: any): boolean =>
      lesson.status === 'אושר' ||
      lesson.status === 'הושלם';

    const activeChildren = new Set<string>(
      rows
        .filter(isActiveLesson)
        .map(childKey),
    );

    const cancelledChildren = new Set<string>(
      rows
        .filter(
          (lesson: any) =>
            lesson.status === 'בוטל' &&
            lesson.canceller_role === 'parent' &&
            !activeChildren.has(childKey(lesson)),
        )
        .map(childKey),
    );

    const intakeChildren = new Set<string>(
      rows
        .filter(
          (lesson: any) =>
            isActiveLesson(lesson) &&
            String(lesson.payment_plan_name ?? '').trim() === 'אינטק',
        )
        .map(childKey),
    );

    // באותה משבצת, כל אינטק ממלא מקום אחד שהתפנה
    // עקב ביטול הורה. המקום אינו נספר פעמיים.
    const remainingCancellations = Math.max(
      0,
      cancelledChildren.size - intakeChildren.size,
    );

    const childrenCount =
      activeChildren.size + remainingCancellations;

   record(
  payee,
  slot,
  ridingId,
  ridingName,
  childrenCount,
  false,
);
  }

  // ימי היעדרות והגנה מפני צבירת הפסקות ביום היעדרות.
  const blockedDays = new Set<string>();

  const month = String(
    data.month ??
    (data.lessons ?? [])[0]?.lesson_date ??
    '',
  ).slice(0, 7);

  for (const absence of data.absences ?? []) {
    if (!absence.all_day) {
      continue;
    }

    const id = String(absence.instructor_id_number);

    const payee = person(
      `instructor:${id}`,
      instructors.get(id) ?? id,
      false,
    );

    const endDate = String(absence.to_ts).slice(0, 10);
    const endTime = String(absence.to_ts).slice(11, 19);

    const cursor = new Date(
      `${String(absence.from_ts).slice(0, 10)}T12:00:00Z`,
    );

    if (!Number.isFinite(cursor.getTime())) {
      throw new Error('תאריך היעדרות לא תקין');
    }

    while (
      cursor.toISOString().slice(0, 10) <= endDate
    ) {
      const day = cursor.toISOString().slice(0, 10);

      const inMonth = !month || day.startsWith(month);

      const excludedEnd =
        day === endDate &&
        endTime === '00:00:00';

      if (inMonth && !excludedEnd) {
        blockedDays.add(`${id}|${day}`);

        const target =
          String(absence.category).toUpperCase() === 'SICK'
            ? payee.sick
            : payee.vacation;

        target.add(day);
      }

      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  const breakTypes = (reference.ridingTypes ?? []).filter(
    (type: any) =>
      String(type.code).toLowerCase() === 'break',
  );

  const breakSeen = new Set<string>();
  const occupied = new Map<string, {start:string;end:string}[]>();
  function block(id:string,date:string,start:string,end:string) {
    const key=id+'|'+date;
    if (!occupied.has(key)) occupied.set(key,[]);
    occupied.get(key)!.push({start,end});
  }
  for (const slot of slots.values()) block(slot.id,slot.date,slot.start,slot.end);
  for (const cover of data.covers ?? []) {
    block(String(cover.original_instructor_id),cover.occur_date,time(cover.start_time),time(cover.end_time));
  }

  for (const item of data.breaks ?? []) {
    const id = String(item.instructor_id_number);
    const day = item.break_date;

    if (
      !originalActivity.has(`${id}|${day}`) ||
      blockedDays.has(`${id}|${day}`)
    ) {
      continue;
    }

    const start = time(item.start_time);
    const end = time(item.end_time);

    const key = JSON.stringify([id, day, start, end]);

    if (breakSeen.has(key)) {
      continue;
    }

    breakSeen.add(key);

    const dayKey = id+'|'+day;
    if (occupied.get(dayKey)?.some(span=>span.start<end && span.end>start)) continue;
    const payee = person(
      `instructor:${id}`,
      instructors.get(id) ?? id,
      false,
    );

    record(
      payee,
      {
        id,
        date: day,
        start,
        end,
        active: true,
        intake: false,
        status: '',
      },
      breakTypes.length === 1 ? breakTypes[0].id : null,
      'הפסקה',
      0,
      true,
    );
  }

  if (!workbook) return {lines,summary:[],details,salary:[],rateDetails:[],
    warnings: [...warnings].map(message=>({'בדיקה נדרשת':message}))};

  // צוברים דקות לכל סוג וגרסת תעריף, ואז מעגלים לאגורה.
  const financial = [...buckets.values()].map(bucket => ({
  ...bucket,

  amount: bucket.external || bucket.hourly == null
    ? null
    : Math.round(
        bucket.minutes * bucket.hourly / 60,
      ),
}));

  const orderedPeople = [...people.values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'he'),
  );

  const totalMinutes = (payee: any): number =>
    payee.privateMinutes +
    payee.pairMinutes +
    payee.groupMinutes +
    payee.breakMinutes;

  const totalFor = (payee: any): number | string => {
    const own = financial.filter(
      bucket => bucket.personId === payee.id,
    );

    if (payee.external) {
      return 'תשלום חיצוני';
    }

    if (own.length && own.every(bucket => bucket.amount == null)) return 'לבירור';
    return own.reduce(
      (sum, bucket) => sum + (bucket.amount ?? 0),
      0,
    ) / 100;
  };

  const summary = orderedPeople.map(payee => ({
    'מדריך/מחליף': payee.name,
    'סוג עובד': payee.external ? 'מחליף חיצוני' : 'מדריך',

    'מספר שיעורים פרטיים': payee.privateCount,
    'זמן שיעורים פרטיים': clock(payee.privateMinutes),

    'מספר שיעורים זוגיים': payee.pairCount,
    'זמן שיעורים זוגיים': clock(payee.pairMinutes),

    'מספר שיעורים קבוצתיים': payee.groupCount,
    'זמן שיעורים קבוצתיים': clock(payee.groupMinutes),

    'מזהה עובד': payee.id,

    'סה״כ מספר שיעורים':
      payee.privateCount + payee.pairCount + payee.groupCount,

    'סה״כ זמן שיעורים': clock(
      payee.privateMinutes +
      payee.pairMinutes +
      payee.groupMinutes,
    ),

    'מספר הפסקות': payee.breakCount,
    'זמן הפסקות': clock(payee.breakMinutes),

    'מספר פרטי + הפסקות':
      payee.privateCount + payee.breakCount,

    'זמן פרטי + הפסקות': clock(
      payee.privateMinutes + payee.breakMinutes,
    ),

    'מספר אינטייקים': payee.intakeCount,
    'זמן אינטייקים': clock(payee.intakeMinutes),

    'סה״כ זמן לתשלום': clock(totalMinutes(payee)),

    'מספר ימי עבודה': payee.work.size,
    'מספר ימי חופש': payee.vacation.size,
    'מספר ימי מחלה': payee.sick.size,

    'סה״כ שכר': totalFor(payee),
  }));

  const columns = new Map<string, string>();

  for (const type of reference.paymentTypes) {
    if (type.is_active) {
      columns.set(type.id, type.name);
    }
  }

  // גם סוג שאינו פעיל כיום יוצג אם שימש בחודש הדוח.
  for (const bucket of financial) {
    columns.set(bucket.typeId, bucket.label);
  }

  const salary = orderedPeople.map(payee => {
    const row: Record<string, string | number> = {
      'מדריך/מחליף': payee.name,
      'סוג עובד':
        payee.external ? 'מחליף חיצוני' : 'מדריך',

        'מזהה עובד': payee.id,

      'ימי עבודה': payee.work.size,
    };

    for (const [id, label] of columns) {
      const own = financial.filter(
        bucket =>
          bucket.personId === payee.id &&
          bucket.typeId === id,
      );

      const minutes = own.reduce(
        (sum, bucket) => sum + bucket.minutes,
        0,
      );

      const hourlyValues = new Set(
        own.map(bucket => bucket.hourly),
      );

      row[`${label} — שעות`] = minutes / 60;

      row[`${label} — תעריף`] =
  !own.length
    ? ''
    : payee.external
      ? 'תשלום חיצוני'
      : hourlyValues.size > 1
        ? 'משתנה — ראו פירוט'
        : own[0].hourly == null ? 'חסר' : own[0].hourly / 100;

row[`${label} — סכום`] =
  !own.length
    ? ''
    : payee.external
      ? 'תשלום חיצוני'
      : own.every(bucket => bucket.amount == null) ? 'לבירור' : own.reduce(
          (sum, bucket) =>
            sum + (bucket.amount ?? 0),
          0,
        ) / 100;
    }

    row['סה״כ שעות'] = totalMinutes(payee) / 60;
    row['סה״כ שכר'] = totalFor(payee);

    return row;
  });

  const rateDetails = financial.map(bucket => ({
    'מדריך/מחליף': bucket.name,
    'סוג תשלום': bucket.label,

    'מזהה עובד': bucket.personId,

    'שעות': bucket.minutes / 60,

    'תעריף':
      bucket.external
        ? 'תשלום חיצוני'
        : bucket.hourly === null
          ? 'חסר'
          : bucket.hourly / 100,

    'מתאריך תעריף': bucket.effective,

    'סכום':
      bucket.external
        ? 'תשלום חיצוני'
        : bucket.amount === null
          ? 'חסר'
          : bucket.amount / 100,
  }));

  return {
    lines, summary,
    details,
    salary,
    rateDetails,

    warnings: [...warnings].map(message => ({
      'בדיקה נדרשת': message,
    })),
  };
}


export interface PayLine {
  person:string; date:string; start:string; end:string; minutes:number|null;
  children:number|null; kind:string; type:string; rate:number|null; amount:number|null;
  effective?:string; reason:string; eligible:boolean|null;
  state:'verified'|'external'|'review'|'excluded';
}
const qualifies = (r:any) => r.status === 'אושר' || r.status === 'הושלם' ||
  (r.status === 'בוטל' && r.canceller_role === 'parent');
const kinds = (rows:any[]) => [...new Set(rows.map(r=>r.lesson_type || r.appointment_kind || 'שיעור'))].join(' · ');
const hm = (v:unknown) => String(v ?? '').slice(0,5);
const slotKey = (r:any) => JSON.stringify([r.instructor_id,r.lesson_date,hm(r.start_time),hm(r.end_time)]);
const occurrenceKey = (r:any) => JSON.stringify([r.lesson_id,r.lesson_date]);
const validTime = (t:string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const chronological = (a:PayLine,b:PayLine) => (a.date+a.end+a.start).localeCompare(b.date+b.end+b.start);

// Check the entire farm first. No unscoped row, name or diagnostic is sent to a personal caller.
export function buildPayroll(data:any, ownId?:string, workbook=true) {
  if (!Array.isArray(data?.lessons) || !data.reference || ownId === '') throw Error('Incomplete payroll');
  const slots = new Map<string,any[]>(), seen = new Set<string>(), repeated = new Set<string>();
  for (const r of data.lessons) {
    const key = slotKey(r), occurrence = occurrenceKey(r);
    if (seen.has(occurrence)) repeated.add(occurrence);
    seen.add(occurrence);
    if (!slots.has(key)) slots.set(key,[]);
    slots.get(key)!.push(r);
  }
  const extra:PayLine[] = [], lessons:any[] = [], blocked = new Map<string,Array<[string,string]>>();
  const names = new Map<string,string>((data.reference.instructors ?? []).map((v:any)=>[String(v.id),v.name]));
  for (const rows of slots.values()) {
    const first=rows[0], id=String(first.instructor_id ?? ''), date=String(first.lesson_date ?? '');
    const start=hm(first.start_time), end=hm(first.end_time);
    const paid=rows.filter(qualifies);
    const partial=new Set(paid.map(r=>r.external_id ?? null)).size>1;
    const moved=paid.some(r=>r.external_id && (hm(r.cover_start)!==start || hm(r.cover_end)!==end || String(r.original_instructor_id)!==id));
    const reason=rows.some(r=>repeated.has(occurrenceKey(r))) ? 'כפילות מופע' :
      !id || !date || !validTime(start) || !validTime(end) || start>=end || rows.some(r=>!r.lesson_id) ? 'פרטי שיבוץ חסרים' :
      partial ? 'החלפה חלקית במשבצת' : moved ? 'פרטי ההחלפה השתנו' : '';
    if (ownId && id!==ownId) continue;
    const note=(state:'review'|'excluded', why:string, subset:any[]) => extra.push({
      person:names.get(id) ?? 'לא משויך', date,start,end,minutes:null,kind:kinds(subset),type:'',
      children:new Set(subset.map(r=>r.child_id??r.lesson_id)).size,
      eligible:state==='review'?null:false, rate:null,amount:null,state,reason:why
    });
    if (reason || paid[0]?.external_id) {
      const day=id+'|'+date;
      if(!blocked.has(day))blocked.set(day,[]);
      blocked.get(day)!.push([start,end]);
    }
    if (reason) {
      note('review',reason,rows);
      continue;
    }
    if (paid[0]?.external_id) note('excluded','הועבר למחליף חיצוני',paid);
    if (!ownId || !paid[0]?.external_id) lessons.push(...paid);
    const excluded=rows.filter(r=>!qualifies(r));
    if (excluded.length) {
      const reasons = excluded.map(r=>r.status==='בוטל' ?
        'ביטול שאינו מסומן כביטול הורה לפי דוח השכר' :
        'סטטוס שאינו מזכה בדוח השכר · '+(r.status || 'חסר'));
      note('excluded',[...new Set(reasons)].join(' / '),excluded);
    }
  }
  const belongs=(r:any)=>!ownId || String(r.instructor_id_number)===ownId;
  const report=calculate({...data,lessons:lessons.sort((a,b)=>
    (a.lesson_date+a.end_time+a.start_time).localeCompare(b.lesson_date+b.end_time+b.start_time)),
    absences:(data.absences??[]).filter(belongs),
    breaks:(data.breaks??[]).filter((b:any)=>belongs(b) &&
      !blocked.get(b.instructor_id_number+'|'+b.break_date)?.some(([a,z])=>a<hm(b.end_time)&&z>hm(b.start_time))),
    covers:(data.covers??[]).filter((r:any)=>!ownId || String(r.original_instructor_id)===ownId)
  },workbook);
  for (const line of extra) if (line.state==='review') report.warnings.push({
    'בדיקה נדרשת':[line.person,line.date,line.start,line.reason].join(' · ')
  });
  report.lines.push(...extra);
  report.lines.sort(chronological);
  return report;
}

export function israelCutoff(now=new Date()) {
  const fields=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',
    year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
  }).formatToParts(now).map(p=>[p.type,p.value]));
  return fields['year']+'-'+fields['month']+'-'+fields['day']+fields['hour']+':'+fields['minute'];
}
export function summarizePay(lines:PayLine[], cutoff=israelCutoff()) {
  const counts=new Map<string,number>();
  const eligible=payRows(lines,'minutes',cutoff);
  const ended=(l:PayLine)=>l.date+l.end<=cutoff;
  for (const l of eligible) if (ended(l) && l.children) counts.set(l.type,(counts.get(l.type)??0)+1);
  const types=[...counts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count);
  const sum=(rows:PayLine[])=>rows.length && rows.every(l=>l.amount==null) ? null :
    rows.reduce((n,l)=>n+(l.amount??0),0);
  const internal=payRows(lines,'forecast',cutoff);
  const review=internal.filter(l=>l.state==='review');
  return {
    types,total:types.reduce((n,r)=>n+r.count,0), forecast:sum(internal),
    earned:sum(internal.filter(ended)),future:sum(internal.filter(l=>!ended(l))),
    review:review.length,reviewAmount:review.length?sum(review):null,
    minutes:!eligible.length && review.length ? null : eligible.reduce((n,l)=>n+(l.minutes??0),0),
    eligible:!eligible.length && review.length ? null : eligible.filter(l=>l.children).length,excluded:lines.filter(l=>l.state==='excluded').length,
    approved:null,pending:null,paid:null
  };
}

// Apply the metric predicate before paging. Time comparisons use the summary cutoff.
export function payRows(lines:PayLine[], metric:string, cutoff:string) {
  return lines.filter(line=>{
    const internal=line.state==='verified'||line.state==='review';
    const eligible=internal && line.eligible;
    const ended=line.date+line.end<=cutoff;
    switch(metric){
      case 'forecast': case 'afterPay': return internal;
      case 'earned': return internal && ended;
      case 'future': return internal && !ended;
      case 'minutes': return eligible;
      case 'eligible': return eligible && !!line.children;
      case 'tile': return eligible && !!line.children && ended;
      case 'review': case 'excluded': return line.state===metric;
      default: return true;
    }
  });
}
