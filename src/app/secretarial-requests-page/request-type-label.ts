export function requestTypeLabel(type: string): string {
  switch (type) {
    case 'CANCEL_OCCURRENCE': return 'ביטול שיעור';
    case 'INSTRUCTOR_DAY_OFF': return 'יום חופש מדריך';
    case 'NEW_SERIES': return 'סדרת שיעורים';
    case 'ADD_CHILD': return 'הוספת ילד/ה';
    case 'DELETE_CHILD': return 'מחיקת ילד/ה';
    case 'MAKEUP_LESSON': return 'שיעור השלמה';
    case 'FILL_IN': return 'מילוי מקום';
    case 'PARENT_SIGNUP': return 'הרשמת הורה';
    case 'INDEPENDENT_SIGNUP': return 'הרשמת רוכב עצמאי';
    case 'SINGLE_LESSON': return 'שיעור בודד';
    case 'RIDER_SERVICE_REQUEST': return 'בקשת שירות רוכב';
    case 'OTHER_REQUEST': return 'בקשה אחרת';
    default: return type;
  }
}
