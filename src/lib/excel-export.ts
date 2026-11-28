import * as XLSX from "xlsx";

export function downloadExcelWorkbook(
  filename: string,
  sheets: Array<{ name: string; rows: Record<string, string | number>[] }>
) {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(
      sheet.rows.length > 0 ? sheet.rows : [{ หมายเหตุ: "ไม่มีข้อมูล" }]
    );
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
}
