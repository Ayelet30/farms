import { Injectable, inject } from '@angular/core';
import { PayrollApiService } from './payroll-api.service';

@Injectable({
  providedIn: 'root',
})
export class InstructorPayrollReportService {
  private readonly api = inject(PayrollApiService);

  async exportMonth(
    year: number,
    month: number,
    ownReport = false,
  ): Promise<number> {
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      throw new Error('חודש הדוח אינו תקין');
    }

    const monthText =
      `${year}-${String(month).padStart(2, '0')}`;

    const report = await this.api.call<any>(ownReport ? 'ownReport' : 'monthReport', {month: monthText + '-01'});

    const module: any = await import('xlsx');
    const XLSX = module.default ?? module;

    const workbook = createPayrollWorkbook(XLSX, report, year, month);
    XLSX.writeFile(
      workbook,
      `instructors_payroll_${monthText}.xlsx`,
    );

    return report.warnings.length;
  }
}

export { buildPayroll } from '../../../functions/src/payroll-engine';

export function createPayrollWorkbook(XLSX: any, report: any, year: number, month: number) {
    const workbook = XLSX.utils.book_new();

    const sheets: Array<[string, any[]]> = [
      ['סיכום מדריכים', report.summary],
      ['פירוט שעות מדריכים', report.details],
      ['חישוב שכר', report.salary],
      ['פירוט תעריפים', report.rateDetails],
      [
        'בדיקות',
        report.warnings.length
          ? report.warnings
          : [{ 'בדיקה נדרשת': 'לא נמצאו חוסרים בשיוכים ובתעריפים' }],
      ],
    ];

    for (const [name, rows] of sheets) {
      const headers = Array.from(
        new Set<string>(
          rows.flatMap(row => Object.keys(row)),
        ),
      );

      const worksheet = XLSX.utils.json_to_sheet(
        rows,
        { header: headers },
      );

      worksheet['!cols'] = headers.map(header => ({
        wch: Math.min(
          30,
          Math.max(16, header.length + 3),
        ),
      }));

      if (rows.length && headers.length) {
        worksheet['!autofilter'] = {
          ref: XLSX.utils.encode_range({
            s: { r: 0, c: 0 },
            e: {
              r: rows.length,
              c: headers.length - 1,
            },
          }),
        };
      }

      for (let column = 0; column < headers.length; column++) {
        const header = headers[column];

        for (let row = 1; row <= rows.length; row++) {
          const address = XLSX.utils.encode_cell({
            r: row,
            c: column,
          });

          const cell = worksheet[address];

          if (!cell || cell.t !== 'n') {
            continue;
          }

          if (
            header.includes('תעריף') ||
            header.includes('סכום') ||
            header.includes('שכר')
          ) {
            cell.z = '#,##0.00 "₪"';
          } else if (header.includes('שעות')) {
            cell.z = '0.00';
          }
        }
      }

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        name,
      );
    }

    applyPayrollFormulas(XLSX, workbook, report);
    appendAccountantSheet(XLSX, workbook, report, year, month);

    return workbook;
}

function applyPayrollFormulas(
  XLSX: any,
  workbook: any,
  report: any,
): void {
  const salarySheet = workbook.Sheets['חישוב שכר'];
  const detailSheet = workbook.Sheets['פירוט תעריפים'];
  const summarySheet = workbook.Sheets['סיכום מדריכים'];

  const headers = (rows: any[]): string[] =>
    Array.from(
      new Set<string>(
        rows.flatMap(row => Object.keys(row)),
      ),
    );

  const salaryHeaders = headers(report.salary);
  const detailHeaders = headers(report.rateDetails);
  const summaryHeaders = headers(report.summary);

  const address = (
    columns: string[],
    header: string,
    rowIndex: number,
  ): string => {
    const column = columns.indexOf(header);

    if (column < 0) {
      throw new Error(`עמודה חסרה בדוח: ${header}`);
    }

    return XLSX.utils.encode_cell({
      r: rowIndex + 1,
      c: column,
    });
  };

  const formula = (
    sheet: any,
    cellAddress: string,
    expression: string,
  ): void => {
    const cell = sheet[cellAddress];

    if (!cell || cell.t !== 'n') {
      return;
    }

    cell.f = expression;
  };

  // כשהתעריף אחיד, עורכים אותו בגיליון חישוב שכר.
  // שורות הפירוט מפנות לאותו תא.
  report.rateDetails.forEach((detail: any, index: number) => {
    const salaryIndex = report.salary.findIndex(
      (row: any) =>
        row['מזהה עובד'] === detail['מזהה עובד'],
    );

    if (salaryIndex < 0) {
      return;
    }

    const rateHeader =
      `${detail['סוג תשלום']} — תעריף`;

    const salaryRow = report.salary[salaryIndex];

    const rateAddress = address(
      detailHeaders,
      'תעריף',
      index,
    );

    if (typeof salaryRow[rateHeader] === 'number') {
      const sourceAddress = address(
        salaryHeaders,
        rateHeader,
        salaryIndex,
      );

      formula(
        detailSheet,
        rateAddress,
        `'חישוב שכר'!${sourceAddress}`,
      );
    }

    if (typeof detail['סכום'] === 'number') {
      const hoursAddress = address(
        detailHeaders,
        'שעות',
        index,
      );

      formula(
        detailSheet,
        address(detailHeaders, 'סכום', index),
        `ROUND(${hoursAddress}*${rateAddress},2)`,
      );
    }
  });

  report.salary.forEach((row: any, index: number) => {
    const amountCells: string[] = [];

    for (const header of salaryHeaders) {
      if (!header.endsWith(' — סכום')) {
        continue;
      }

      const typeName = header.slice(
        0,
        -' — סכום'.length,
      );

      const matchingCells = report.rateDetails
        .map((detail: any, detailIndex: number) => {
          if (
            detail['מזהה עובד'] !== row['מזהה עובד'] ||
            detail['סוג תשלום'] !== typeName
          ) {
            return null;
          }

          return `'פירוט תעריפים'!${
            address(detailHeaders, 'סכום', detailIndex)
          }`;
        })
        .filter(Boolean);

      const target = address(
        salaryHeaders,
        header,
        index,
      );

      if (typeof row[header] === 'number') {
        formula(
          salarySheet,
          target,
          matchingCells.length
            ? `SUM(${matchingCells.join(',')})`
            : '0',
        );

        amountCells.push(target);
      }
    }

    if (typeof row['סה״כ שכר'] === 'number') {
      formula(
        salarySheet,
        address(salaryHeaders, 'סה״כ שכר', index),
        amountCells.length
          ? `SUM(${amountCells.join(',')})`
          : '0',
      );
    }
  });

  // סיכום המדריכים מתעדכן לפי גיליון חישוב השכר.
  if (report.salary.length) {
    const idColumn = XLSX.utils.encode_col(
      salaryHeaders.indexOf('מזהה עובד'),
    );

    const totalColumn = XLSX.utils.encode_col(
      salaryHeaders.indexOf('סה״כ שכר'),
    );

    const lastRow = report.salary.length + 1;

    report.summary.forEach((row: any, index: number) => {
      if (typeof row['סה״כ שכר'] !== 'number') {
        return;
      }

      const ownId = address(
        summaryHeaders,
        'מזהה עובד',
        index,
      );

      formula(
        summarySheet,
        address(summaryHeaders, 'סה״כ שכר', index),
        `SUMIF('חישוב שכר'!$${idColumn}$2:$${idColumn}$${lastRow},` +
        `${ownId},` +
        `'חישוב שכר'!$${totalColumn}$2:$${totalColumn}$${lastRow})`,
      );
    });
  }

  for (const [sheet, columns] of [
    [salarySheet, salaryHeaders],
    [detailSheet, detailHeaders],
    [summarySheet, summaryHeaders],
  ] as Array<[any, string[]]>) {
    const column = columns.indexOf('מזהה עובד');

    if (column >= 0) {
      sheet['!cols'] ??= [];

      sheet['!cols'][column] = {
        ...sheet['!cols'][column],
        hidden: true,
      };
    }
  }

  workbook.Workbook ??= {};

  workbook.Workbook.CalcPr = {
    ...workbook.Workbook.CalcPr,
    calcMode: 'auto',
    fullCalcOnLoad: true,
    forceFullCalc: true,
  };
}

function appendAccountantSheet(
  XLSX: any,
  workbook: any,
  report: any,
  year: number,
  month: number,
): void {
  const categories = [
    { title: 'פרטי + הפסקות', names: ['פרטי'] },
    { title: 'זוגי', names: ['זוגי'] },
    { title: 'שלישייה', names: ['שלישייה', 'שלישיה'] },
    { title: 'רביעייה', names: ['רביעייה', 'רביעיה'] },
    { title: 'קבוצה', names: ['קבוצה'] },
    { title: 'מערבי', names: ['מערבי'] },
  ];

  const salaryHeaders = Array.from(
    new Set<string>(
      report.salary.flatMap((row: any) => Object.keys(row)),
    ),
  );

  const sourceCell = (
    rowIndex: number,
    header: string,
  ): string | null => {
    const column = salaryHeaders.indexOf(header);

    return column < 0
      ? null
      : `'חישוב שכר'!${XLSX.utils.encode_cell({
          r: rowIndex + 1,
          c: column,
        })}`;
  };

  // A: מספר, B: שם, C: ימים.
  // D:O: שישה זוגות שעות ותעריף.
  // P: סך שעות, Q: נסיעות, R: ניהול, S: בונוס.
  // T: חופשה, U: מחלה, V: מפרעות, W: סיום עבודה.
  // X:Z: הערות.
  const rows: any[][] = Array.from(
    { length: 8 },
    () => [],
  );

  rows[0][0] = 'דוח נתוני שכר';
  rows[1][0] = `חודש ${String(month).padStart(2, '0')}/${year}`;

  rows[5][2] = 'סה״כ ימים ושעות לפי דוח נוכחות';

  rows[6][0] = 'מספר';
  rows[6][1] = 'שם העובד/ת';
  rows[6][2] = 'ימי עבודה';

  categories.forEach((category, index) => {
    const column = 3 + index * 2;

    rows[6][column] = category.title;
    rows[7][column] = 'שעות';
    rows[7][column + 1] = 'תעריף';
  });

  rows[6][15] = 'סה״כ שעות';
  rows[6][19] = 'היעדרות בימים';

  rows[7][16] = 'נסיעות יומי';
  rows[7][17] = 'ניהול';
  rows[7][18] = 'בונוס';
  rows[7][19] = 'חופשה';
  rows[7][20] = 'מחלה';
  rows[7][21] = 'מפרעות';
  rows[7][22] = 'תאריך סיום עבודה';
  rows[7][23] = 'הערות לתלוש';

  const summaryById = new Map<string, any>(
    report.summary.map((row: any) => [
      row['מזהה עובד'],
      row,
    ]),
  );

  report.salary.forEach((salary: any, index: number) => {
    const summary = summaryById.get(salary['מזהה עובד']);
    const row: any[] = [];

    row[0] = index + 1;
    row[1] = salary['מדריך/מחליף'];
    row[2] = salary['ימי עבודה'] ?? 0;

    categories.forEach((category, categoryIndex) => {
      const name = category.names.find(
        candidate =>
          Object.prototype.hasOwnProperty.call(
            salary,
            `${candidate} — שעות`,
          ),
      );

      const column = 3 + categoryIndex * 2;

      row[column] = name
        ? salary[`${name} — שעות`] ?? 0
        : 0;

      row[column + 1] = name
        ? salary[`${name} — תעריף`] === ''
          ? 0
          : salary[`${name} — תעריף`] ?? 0
        : 0;
    });

    row[15] = salary['סה״כ שעות'] ?? 0;

    // רכיבים ידניים נשארים ריקים.
    // ימי היעדרות אינם אישור אוטומטי לתשלום.
    row[19] = summary?.['מספר ימי חופש'] ?? 0;
    row[20] = summary?.['מספר ימי מחלה'] ?? 0;

    const notes: string[] = [];
    if (report.warnings.length) notes.push('דוח חלקי — ראו גיליון בדיקות');

    if (salary['סוג עובד'] === 'מחליף חיצוני') {
      notes.push('מחליף חיצוני — תשלום עצמאי');
    }

    if (
      categories.some(category =>
        category.names.some(name =>
          String(salary[`${name} — תעריף`] ?? '')
            .includes('משתנה'),
        ),
      )
    ) {
      notes.push('תעריפים משתנים במהלך החודש — ראו פירוט תעריפים');
    }

    const unclassified = Number(salary['ללא שיוך — שעות'] ?? 0);

    if (unclassified > 0) {
      notes.push(`${unclassified} שעות ללא סיווג — נדרשת בדיקה`);
    }

    if (row[19] || row[20]) {
      notes.push('ימי ההיעדרות מוצגים לבדיקה ואישור');
    }

    row[23] = notes.join('; ');
    rows.push(row);
  });

  const totalRowIndex = rows.length;
  rows.push(['', 'סה״כ']);

  const sheet = XLSX.utils.aoa_to_sheet(rows);

  const setFormula = (
    row: number,
    column: number,
    expression: string,
    value: number | string,
  ): void => {
    sheet[XLSX.utils.encode_cell({ r: row, c: column })] = {
      t: typeof value === 'number' ? 'n' : 's',
      v: value,
      f: expression,
    };
  };

  report.salary.forEach((salary: any, index: number) => {
    const targetRow = index + 8;

    categories.forEach((category, categoryIndex) => {
      const name = category.names.find(
        candidate =>
          Object.prototype.hasOwnProperty.call(
            salary,
            `${candidate} — שעות`,
          ),
      );

      if (!name) {
        return;
      }

      const column = 3 + categoryIndex * 2;
      const hoursSource = sourceCell(index, `${name} — שעות`);
      const rateSource = sourceCell(index, `${name} — תעריף`);

      if (hoursSource) {
        setFormula(
          targetRow,
          column,
          hoursSource,
          rows[targetRow][column],
        );
      }

      // תעריף מספרי מקושר לתא העריכה בגיליון חישוב שכר.
      // תעריף משתנה או תשלום חיצוני נשמרים כטקסט.
      if (
        rateSource &&
        typeof salary[`${name} — תעריף`] === 'number'
      ) {
        setFormula(
          targetRow,
          column + 1,
          rateSource,
          rows[targetRow][column + 1],
        );
      }
    });

    setFormula(
      targetRow,
      15,
      sourceCell(index, 'סה״כ שעות')!,
      salary['סה״כ שעות'] ?? 0,
    );
  });

  // סיכום שעות וימים בלבד; אין לסכם תעריפים יומיים.
  for (const column of [2, 3, 5, 7, 9, 11, 13, 15, 19, 20]) {
    const letter = XLSX.utils.encode_col(column);
    const value = report.salary.reduce(
      (sum: number, _: any, index: number) =>
        sum + Number(rows[index + 8][column] ?? 0),
      0,
    );

    setFormula(
      totalRowIndex,
      column,
      report.salary.length
        ? `SUM(${letter}9:${letter}${totalRowIndex})`
        : '0',
      value,
    );
  }

  sheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 25 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 25 } },
    { s: { r: 5, c: 2 }, e: { r: 5, c: 15 } },
    { s: { r: 6, c: 0 }, e: { r: 7, c: 0 } },
    { s: { r: 6, c: 1 }, e: { r: 7, c: 1 } },
    { s: { r: 6, c: 2 }, e: { r: 7, c: 2 } },
    { s: { r: 6, c: 15 }, e: { r: 7, c: 15 } },
    { s: { r: 6, c: 19 }, e: { r: 6, c: 20 } },
    { s: { r: 7, c: 23 }, e: { r: 7, c: 25 } },
    ...categories.map((_, index) => ({
      s: { r: 6, c: 3 + index * 2 },
      e: { r: 6, c: 4 + index * 2 },
    })),
    ...report.salary.map((_: any, index: number) => ({
      s: { r: index + 8, c: 23 },
      e: { r: index + 8, c: 25 },
    })),
  ];

  sheet['!cols'] = Array.from({ length: 26 }, (_, column) => ({
    wch:
      column === 0 ? 7 :
      column === 1 ? 25 :
      column === 22 ? 18 :
      column >= 23 ? 15 :
      12,
  }));

  sheet['!rows'] = rows.map((_, index) => ({
    hpt: index === 6 || index === 7 ? 32 : 24,
  }));

  for (let row = 8; row <= totalRowIndex; row++) {
    for (let column = 3; column <= 18; column++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: column })];

      if (cell?.t === 'n') {
        cell.z = '0.00';
      }
    }
  }

  workbook.Workbook ??= {};
  workbook.Workbook.Views ??= [{}];

  if (!workbook.Workbook.Views.length) {
    workbook.Workbook.Views.push({});
  }

  workbook.Workbook.Views[0].RTL = true;

  XLSX.utils.book_append_sheet(workbook, sheet, 'דוח לרואה חשבון');

  // מציגים את הטאב החדש ראשון.
  workbook.SheetNames = [
    'דוח לרואה חשבון',
    ...workbook.SheetNames.filter(
      (name: string) => name !== 'דוח לרואה חשבון',
    ),
  ];
}