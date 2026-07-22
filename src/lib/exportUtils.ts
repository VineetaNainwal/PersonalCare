import { MedicalRecord } from '../types';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { parseGenericTests } from '../components/GenericTestsDisplay';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

export function formatGenericTestsForExport(rawText: string | undefined | null): string {
  if (!rawText || !rawText.trim()) return '';
  const groups = parseGenericTests(rawText);
  if (!groups || groups.length === 0) return rawText.trim().replace(/\n/g, ' ');

  return groups.map(group => {
    const paramsStr = group.params.map(p => `${p.label}: ${p.value}`).join(', ');
    return `${group.title}: ${paramsStr}`;
  }).join(' | ');
}

const escapeCSVCell = (val: string | number | undefined | null): string => {
  if (val === undefined || val === null) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
};

export const exportToCSV = (records: MedicalRecord[]) => {
  const headers = [
    'Date', 'Weight', 
    'Urine Prot', 'Urine Cr', 'Urine P/C', 'Urine A/C',
    'HB', 'WBC', 'Platelets', 'Hematocrit', 'RBC',
    'KFT Urea', 'KFT Cr',
    'TAC Level',
    'Generic Tests',
    'Notes'
  ];

  const rows = records.map(r => [
    r.date, r.weight || '',
    r.rur_protein || '', r.rur_creatinine || '', r.rur_pc_ratio || '', r.rur_ac_ratio || '',
    r.rhm_hb || '', r.rhm_wbc || '', r.rhm_platelets || '', r.rhm_hematocrit || '', r.rhm_rbc || '',
    r.rch_urea || '', r.rch_creatinine || '',
    r.rst_tac_level || '',
    formatGenericTestsForExport(r.generic_tests),
    r.notes || ''
  ].map(escapeCSVCell));

  const headerRow = headers.map(escapeCSVCell).join(',');
  const csvContent = [headerRow, ...rows.map(row => row.join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `vineeta_reports_${format(new Date(), 'yyyy-MM-dd')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToPDF = (records: MedicalRecord[]) => {
  const doc = new jsPDF();
  
  doc.setFontSize(20);
  doc.text('RenalFlow: Patient Medical Reports', 14, 22);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on: ${format(new Date(), 'PPP p')}`, 14, 30);

  const tableRows = records.map(r => {
    const formattedGeneric = formatGenericTestsForExport(r.generic_tests);
    return [
      format(new Date(r.date), 'MMM dd, yyyy'),
      r.rst_tac_level || '-',
      r.rch_creatinine || '-',
      r.rch_urea || '-',
      r.rhm_hb || '-',
      r.rur_pc_ratio || '-',
      formattedGeneric ? (formattedGeneric.substring(0, 45) + (formattedGeneric.length > 45 ? '...' : '')) : '-',
      (r.notes || '').substring(0, 30) + (r.notes?.length && r.notes.length > 30 ? '...' : '')
    ];
  });

  doc.autoTable({
    head: [['Date', 'TAC', 'Cr', 'Urea', 'HB', 'P/C', 'Generic Tests', 'Notes']],
    body: tableRows,
    startY: 35,
    theme: 'grid',
    headStyles: { fillColor: [107, 142, 107] }, // sage
    styles: { fontSize: 8 },
  });

  doc.save(`vineeta_reports_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
};
