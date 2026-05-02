import jsPDF from 'jspdf';

export async function exportPDF(stageRef) {
  if (!stageRef.current) return;
  const stage = stageRef.current;
  const dataURL = stage.toDataURL({ pixelRatio: 2 });
  const w = stage.width();
  const h = stage.height();

  const orientation = w > h ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'letter' });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const ratio = Math.min(pageW / w, pageH / h) * 0.95;
  const imgW = w * ratio;
  const imgH = h * ratio;

  pdf.addImage(dataURL, 'PNG', (pageW - imgW) / 2, (pageH - imgH) / 2, imgW, imgH);
  pdf.save('floor-plan.pdf');
}
