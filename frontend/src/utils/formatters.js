export const ROLE_TH = {
  admin: 'ผู้ดูแลระบบ',
  executive: 'ผู้บริหาร',
  manager: 'หัวหน้าแผนก',
  analyst: 'ผู้วิเคราะห์ข้อมูล',
};

export const STATUS_TH = {
  green: 'ผ่านเป้าหมาย',
  amber: 'ต้องเฝ้าระวัง',
  red: 'ต่ำกว่าเกณฑ์',
  no_data: 'ยังไม่มีข้อมูล',
};

export const PLAN_TH = {
  open: 'รอดำเนินการ',
  in_progress: 'กำลังเร่งแก้ไข',
  resolved: 'แก้ไขสำเร็จแล้ว',
};

export function fmtNumber(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
  return Number(n).toLocaleString('th-TH', { maximumFractionDigits: 2 });
}

export function explainKpiInPlainThai(card) {
  if (card.actual === null || card.target === null) {
    return { text: 'รอการบันทึกข้อมูลผลงานหรือเป้าหมายในรอบนี้', cls: '' };
  }
  const diff = Number(card.actual) - Number(card.target);
  const absDiff = fmtNumber(Math.abs(diff));

  if (card.direction === 'higher_is_better') {
    if (diff > 0) {
      return { text: `ทำได้เกินเป้าหมาย +${absDiff} ${card.unit}`, cls: 'color-green' };
    }
    if (diff === 0) {
      return { text: 'ทำได้ตรงตามเป้าหมายพอดี', cls: 'color-green' };
    }
    return {
      text: `ยังขาดอีก ${absDiff} ${card.unit} จึงจะถึงเป้าหมาย`,
      cls: card.status === 'red' ? 'color-red' : 'color-amber',
    };
  }

  if (diff <= 0) {
    return { text: `ควบคุมได้ดีกว่าเกณฑ์ที่กำหนด (${absDiff} ${card.unit})`, cls: 'color-green' };
  }
  return {
    text: `สูงเกินเพดานที่กำหนดอยู่ +${absDiff} ${card.unit} (ค่ายิ่งน้อยยิ่งดี)`,
    cls: card.status === 'red' ? 'color-red' : 'color-amber',
  };
}
