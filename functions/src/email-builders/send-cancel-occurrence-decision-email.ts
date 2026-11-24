function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function fmtTime(time: string | null): string {
  return time?.trim().slice(0, 5) || '—';
}

function fmtDate(date: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return parts ? `${parts[3]}.${parts[2]}.${parts[1]}` : date;
}

export type CancelOccurrenceDecisionEmailArgs = {
  kind: 'approved' | 'rejected';
  farmName: string;
  parentName: string;
  childName: string;
  occurDate: string;
  startTime: string | null;
  endTime: string | null;
  instructorName: string | null;
  cancellationReason?: string | null;
  decisionNote?: string | null;
  // Pass the effective values from the server after approving the cancellation.
  isBillable?: boolean | null;
  isMakeupAllowed?: boolean | null;
  isMakeupBillable?: boolean | null;
};

function buildApprovedEmail(a: CancelOccurrenceDecisionEmailArgs) {
  const subject = `הודעה חשובה מ${a.farmName}`;
  const heading = 'אישור בקשת ביטול שיעור';
  const greeting = a.parentName.trim() ? `שלום ${a.parentName.trim()},` : 'הורים יקרים, שלום וברכה 🌿';
  const confirmation = 'בקשתך אושרה במערכת ✅';
  const date = fmtDate(a.occurDate);
  const start = a.startTime?.trim();
  const end = a.endTime?.trim();
  const time = start && end ? `${fmtTime(start)}–${fmtTime(end)}` : fmtTime(start || end || null);
  const billing = a.isBillable === false ? ' ואינו מחויב' : '';
  const treatment = `הטיפול של ${a.childName}, שנקבע לתאריך ${date}${start ? ` בשעה ${fmtTime(start)}` : ''}, מבוטל${billing}.`;
  const reason = a.cancellationReason?.trim();
  const note = a.decisionNote?.trim();

  const details = [
    ['חווה', a.farmName],
    ['ילד/ה', a.childName],
    ['תאריך', date],
    ['שעה', time],
    ['מדריך/ה', a.instructorName?.trim() || '—'],
    ...(reason ? [['סיבת הביטול', reason]] : []),
  ];

  const policy: string[] = [];
  if (a.isMakeupAllowed === true) {
    policy.push('אפשר לתאם טיפול חלופי מול החווה, בהתאם לזמינות.');
  } else if (a.isMakeupAllowed === false) {
    policy.push('הטיפול אינו מזכה בשיעור השלמה.');
  }
  if (a.isBillable === true) {
    policy.push('הטיפול יחויב בהתאם לכללי הביטול של החווה.');
  }
  if (a.isMakeupAllowed === true && a.isMakeupBillable === true) {
    policy.push('טיפול חלופי שיתקיים יחויב כרגיל.');
  } else if (a.isMakeupAllowed === true && a.isMakeupBillable === false) {
    policy.push('טיפול חלופי שיתקיים לא יחויב.');
  }

  const detailsHtml = details.map(([label, value]) => {
    const direction = label === 'שעה' || label === 'תאריך' ? ' dir="ltr" style="display:inline-block"' : '';
    return `<div><b>${escapeHtml(label)}:</b> <span${direction}>${escapeHtml(value)}</span></div>`;
  }).join('\n');
  const policyHtml = policy.length ? `
    <div style="margin-top:8px;padding:10px 14px;border:1px solid #d8dce6;border-radius:10px;background:#eaedf5">
      <strong>לפי נהלי החווה:</strong>
      ${policy.map(line => `<div>${escapeHtml(line)}</div>`).join('')}
    </div>` : '';

  const automatic = `הודעה זו נשלחה אוטומטית ממערכת ${a.farmName}.`;
  const html = `
    <div dir="rtl" style="max-width:580px;margin:0 auto;padding:16px;background:#f6f7fb;color:#111827;font-family:Arial,Helvetica,sans-serif;line-height:1.55;text-align:right">
      <h2 style="margin:0 0 8px;font-size:21px">${escapeHtml(heading)}</h2>
      <div>${escapeHtml(greeting)}</div>
      <strong>${escapeHtml(confirmation)}</strong>
      <div style="margin-top:12px;padding:10px 14px;border:1px solid #d8dce6;border-radius:10px">
        ${detailsHtml}
      </div>
      <p style="margin:12px 0 8px"><strong>${escapeHtml(treatment)}</strong></p>
      ${policyHtml}
      ${note ? `<p><strong>הערה:</strong> ${escapeHtml(note)}</p>` : ''}
      <div style="margin-top:14px;padding-top:9px;border-top:1px solid #d8dce6;text-align:center;font-size:12px">
        <strong style="font-size:14px">אין להשיב למייל זה</strong><br>
        ${escapeHtml(automatic)}<br>
        לשאלות אפשר לפנות למזכירות החווה.
      </div>
    </div>
  `.trim();

  const text = [
    heading,
    `${greeting}\n${confirmation}`,
    details.map(([label, value]) => `${label}: ${value}`).join('\n'),
    treatment,
    ...(policy.length ? [`לפי נהלי החווה:\n${policy.join('\n')}`] : []),
    ...(note ? [`הערה: ${note}`] : []),
    `אין להשיב למייל זה\n${automatic}\nלשאלות אפשר לפנות למזכירות החווה.`,
  ].join('\n\n');

  return { subject, html, text };
}

export function buildCancelOccurrenceDecisionEmail(a: CancelOccurrenceDecisionEmailArgs) {
  if (a.kind === 'approved') return buildApprovedEmail(a);

  const subject = `דחיית בקשת ביטול שיעור – ${a.childName} (${a.farmName})`;
  const header = 'הבקשה נדחתה ❌';
  const range = `${fmtTime(a.startTime)}–${fmtTime(a.endTime)}`;
  const actionLine = 'השיעור נשאר כמתוכנן (לא בוטל).';
  const noteHtml = a.decisionNote
    ? `<div style="margin-top:12px;padding:10px;border:1px solid #eee;border-radius:10px">
         <b>הערה:</b> ${escapeHtml(a.decisionNote)}
       </div>`
    : '';

  const html = `
  <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;line-height:1.5;color:#1f2937">
    <h2 style="margin:0 0 10px">${escapeHtml(header)}</h2>
    <div style="margin-bottom:10px">שלום ${escapeHtml(a.parentName)},</div>

    <div style="border:1px solid #e5e7eb;border-radius:12px;padding:12px;background:#fff">
      <div style="font-weight:700;margin-bottom:6px">פרטי השיעור:</div>
      <div>ילד/ה: <b>${escapeHtml(a.childName)}</b></div>
      <div>תאריך: <b>${escapeHtml(a.occurDate)}</b></div>
      <div>שעה: <b>${escapeHtml(range)}</b></div>
      <div>מדריך/ה: <b>${escapeHtml(a.instructorName ?? '—')}</b></div>
    </div>

    <div style="margin-top:12px;font-weight:700">${escapeHtml(actionLine)}</div>
    ${noteHtml}

    <div style="margin-top:14px;color:#6b7280;font-size:13px">
      נשלח ממערכת ${escapeHtml(a.farmName)}
    </div>
  </div>
  `.trim();

  const text = `${header}
שלום ${a.parentName}

פרטי השיעור:
ילד/ה: ${a.childName}
תאריך: ${a.occurDate}
שעה: ${range}
מדריך/ה: ${a.instructorName ?? '—'}

${actionLine}
${a.decisionNote ? `הערה: ${a.decisionNote}` : ''}
`.trim();

  return { subject, html, text };
}
