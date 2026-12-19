export type BuildParentOfferEmailArgs = {
    parentName: string;
    childName: string;
    farmName: string;
    instructorName: string;
    seriesStartDate: string;
    startTime: string;
    endTime: string;
    expiresAt: string;
    timezone: string;
    warnings?: {
        date: string;
        reason: string;
    }[];
};

export function buildParentOfferEmail(
    args: BuildParentOfferEmailArgs
) {
    const subject = `הצעת שיעור – ${args.farmName}`;

    const startDate = formatDate(args.seriesStartDate);

    const timeRange =
        `${args.startTime.slice(0, 5)}–${args.endTime.slice(0, 5)}`;

    const expiresAt = new Intl.DateTimeFormat('he-IL', {
        timeZone: args.timezone,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).format(new Date(args.expiresAt));

    const details: Array<[string, string]> = [
        ['שם הילד/ה', args.childName],
        ['תאריך תחילת הסדרה', startDate],
        ['שעות השיעור', timeRange],
        ['מדריך/ה', args.instructorName],
        ['מועד אחרון למענה', expiresAt]
    ];

    const rowsHtml = details.map(([label, value]) => `
        <tr>
            <td style="
                padding:10px 12px;
                border-bottom:1px solid #d5dcc1;
                color:#657d35;
                font-weight:bold;
                ">
                ${esc(label)}
            </td>

            <td style="
                padding:10px 12px;
                border-bottom:1px solid #d5dcc1;
                color:#30402b;
                ">
                ${label === 'שעות השיעור'
            ? `<span dir="ltr">${esc(value)}</span>`
            : esc(value)
        }
            </td>
        </tr>
    `).join('');

    const warnings = args.warnings ?? [];

    const warningTitle =
        'מידע חשוב בנוגע למועדי השיעורים';

    const warningFooter =
        'ניתן לברר את הפרטים מול מזכירות החווה. ' +
        'מועדי השיעורים הסופיים ייקבעו בעת השיבוץ.';

    const warningLines = warnings.map(warning =>
        `ייתכן שלא יתקיים שיעור בתאריך ${formatDate(warning.date)
        } עקב ${warning.reason}.`
    );

    const warningsHtml = warnings.length
        ? `
        <div style="
            margin:16px 0;
            padding:14px;
            background:#fff9e8;
            border:1px solid #e4d5a4;
            border-radius:10px;
            color:#8a7339;
            font-size:14px;
        ">
            <strong>${esc(warningTitle)}</strong>

            ${warningLines.map(line =>
            `<p>${esc(line)}</p>`
        ).join('')}

            <p>${esc(warningFooter)}</p>
        </div>
    `
        : '';

    const html = `
        <div dir="rtl" style="
            font-family:Arial,sans-serif;
            line-height:1.7;
            color:#30402b;
            max-width:640px;
            margin:0 auto;
        ">

            <div style="
                background:#758d43;
                color:#ffffff;
                padding:20px;
                text-align:center;
                border-radius:12px 12px 0 0;
            ">
                <h2 style="margin:0">
                    ${esc(args.farmName)}
                </h2>

                <div>הצעת שיעור</div>
            </div>

            <div style="
                padding:24px;
                background:#fffdf8;
                border:1px solid #d5dcc1;
            ">

                <p>שלום ${esc(args.parentName)},</p>

                <p>
                    נמצאה התאמה לבקשת ההמתנה עבור
                    <b>${esc(args.childName)}</b>.
                    הצעת שיעור ממתינה לך במערכת.
                </p>

                <table cellpadding="0" cellspacing="0"
                    style="
                        width:100%;
                        border-collapse:collapse;
                        background:#f5f7ed;
                        margin:16px 0;
                    ">
                    ${rowsHtml}
                </table>

                ${warningsHtml}

                <p>
                    לצפייה בהצעה ולאישור או לדחייה,
                    יש להיכנס למערכת.
                    פרטי ההצעה העדכניים מופיעים במערכת.
                </p>

                <div style="
                    text-align:center;
                    margin:24px 0;
                ">
                    <a href="https://smart-farm.org"
                        style="
                            display:inline-block;
                            background:#758d43;
                            color:#ffffff;
                            padding:12px 28px;
                            border-radius:10px;
                            text-decoration:none;
                            font-weight:bold;
                        ">
                        כניסה למערכת
                    </a>
                </div>

                <p style="
                    font-size:13px;
                    color:#697853;
                    border-top:1px solid #d5dcc1;
                    padding-top:14px;
                ">
                    אישור הצעה אינו מהווה שיבוץ סופי
                    או שמירת מקום.
                    השיבוץ כפוף לאישור המזכירות
                    ולבדיקת זמינות נוספת.
                </p>

                <p>
                    בברכה,<br>
                    צוות ${esc(args.farmName)}
                </p>

                <p style="color:#888;font-size:12px">
                    הודעה אוטומטית ממערכת Smart Farm
                </p>

            </div>
        </div>
    `.trim();

    const text = [
        subject,
        '',
        `שלום ${args.parentName},`,
        '',
        `הצעת שיעור עבור ${args.childName} ממתינה לך במערכת.`,
        '',
        ...details.map(([label, value]) =>
            `${label}: ${value}`
        ),
        '',
        ...(warnings.length
            ? [
                warningTitle,
                ...warningLines,
                warningFooter,
                ''
            ]
            : []),
        'לצפייה בהצעה ולאישור או לדחייה:',
        'https://smart-farm.org',
        '',
        'אישור ההצעה אינו מהווה שיבוץ סופי או שמירת מקום.',
        'השיבוץ כפוף לאישור המזכירות ולבדיקת זמינות נוספת.',
        '',
        `בברכה, צוות ${args.farmName}`
    ].join('\n');

    return { subject, html, text };
}

function formatDate(date: string): string {
    const parts = date.split('-');

    return parts.length === 3
        ? `${parts[2]}/${parts[1]}/${parts[0]}`
        : date;
}

function esc(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}