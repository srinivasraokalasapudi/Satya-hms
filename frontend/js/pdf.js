// Real PDF generation (jsPDF, runs in the browser) -> downloads a file directly.
// No window.print() involved, so no print dialog / "Save as PDF" chooser.

function pdfSafe(s) {
  // jsPDF's built-in fonts can't draw the rupee sign or emoji
  return String(s == null ? '' : s).replace(/₹/g, 'Rs. ').replace(/[^\x20-\x7E\n]/g, '');
}
const pdfRs = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN');

function pdfSave(doc, filename) {
  try {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    console.error(err);
    doc.save(filename);
  }
}

function pdfNew() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('error', 'PDF library could not load. Check your internet connection and refresh the page.');
    return null;
  }
  return new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
}

function pdfHeader(doc, title, subtitle) {
  doc.setFillColor(6, 40, 61);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
  doc.text('Satya Multi-Speciality Hospital', 14, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  doc.text(pdfSafe(subtitle), 14, 20);
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
  doc.text(pdfSafe(title), 14, 40);
  return 48;
}

function pdfRow(doc, y, label, value, bold) {
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(100, 116, 139);
  doc.text(pdfSafe(label), 14, y);
  doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setTextColor(15, 23, 42);
  const lines = doc.splitTextToSize(pdfSafe(value) || '-', 130);
  doc.text(lines, 62, y);
  return y + Math.max(7, lines.length * 5.5);
}

function pdfSection(doc, y, heading, body) {
  if (y > 255) { doc.addPage(); y = 20; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(30, 41, 59);
  doc.text(pdfSafe(heading), 14, y);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105);
  const lines = doc.splitTextToSize(pdfSafe(body) || '-', 182);
  doc.text(lines, 14, y + 6);
  return y + 6 + lines.length * 5 + 6;
}

function downloadReportPdf(patientId) {
  const p = state.patients.find(x => x.id === patientId);
  if (!p) return showToast('error', 'Select a patient first.');
  const doc = pdfNew(); if (!doc) return;

  const tests = state.services.bloodTests.concat(state.services.scans)
    .filter(x => x.patientName === p.name).map(x => x.testName).join(', ');
  const meds = state.pharmacy.filter(x => x.patientName === p.name).map(x => x.medicineName).join('; ');

  let y = pdfHeader(doc, 'Single Medical Record (Unified Electronic Health Report)', 'EHR-' + p.id);
  y = pdfRow(doc, y, 'Patient Name', p.name, true);
  y = pdfRow(doc, y, 'Patient ID', p.id);
  y = pdfRow(doc, y, 'Age / Blood Group', `${p.age} Yrs / ${p.bloodGroup}`);
  y = pdfRow(doc, y, 'Phone', p.phone);
  y = pdfRow(doc, y, 'Doctor', p.doctorAssigned);
  y = pdfRow(doc, y, 'Generated', new Date().toLocaleString('en-IN'));
  y += 4;
  y = pdfSection(doc, y, 'Doctor Diagnosis', p.problem);
  y = pdfSection(doc, y, 'Lab Tests & Imaging', tests || 'None recorded');
  y = pdfSection(doc, y, 'Prescribed Medicines', meds || 'None issued');

  // ---- Billing ----
  const b = getBill(p.id);
  if (b) {
    if (y > 200) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(30, 41, 59);
    doc.text('Billing', 14, y); y += 7;
    [['OP Consultation Fee', b.opFee], ['Surgery Fees', b.surgeryFee], ['Blood Test Fees', b.bloodFee],
     ['Scan Fees', b.scanFee], ['Pharmacy Fees', b.pharmacyFee]].forEach(([label, amt]) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105);
      doc.text(label, 14, y); doc.text(pdfRs(amt), 196, y, { align: 'right' });
      doc.setDrawColor(226, 232, 240); doc.line(14, y + 2, 196, y + 2);
      y += 8;
    });
    if (getBillDiscount(b) > 0) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105);
      doc.text('Subtotal', 14, y); doc.text(pdfRs(getBillSubtotal(b)), 196, y, { align: 'right' }); y += 7;
      doc.setTextColor(5, 150, 105);
      doc.text('Discount (' + DISCOUNT_PERCENT + '%)', 14, y); doc.text('- ' + pdfRs(getBillDiscount(b)), 196, y, { align: 'right' }); y += 8;
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(15, 23, 42);
    doc.text('Total', 14, y + 3); doc.text(pdfRs(getBillTotal(b)), 196, y + 3, { align: 'right' });
    y += 12;
    y = pdfRow(doc, y, 'Payment', b.paidStatus ? 'PAID via ' + (b.paymentMethod || '-') : 'PAYMENT PENDING', true);
    if (b.paidAt) y = pdfRow(doc, y, 'Paid on', new Date(b.paidAt).toLocaleString('en-IN'));
  }

  pdfSave(doc, `Medical-Report-${p.id}-${p.name.replace(/\s+/g, '_')}.pdf`);
  showToast('success', 'Report downloaded.', 3000);
}

function downloadBillPdf(patientId) {
  const b = getBill(patientId);
  if (!b) return showToast('error', 'No bill found.');
  const p = state.patients.find(x => x.id === patientId);
  const doc = pdfNew(); if (!doc) return;

  let y = pdfHeader(doc, 'Patient Bill', 'Bill for ' + patientId);
  y = pdfRow(doc, y, 'Patient', p ? p.name : patientId, true);
  y = pdfRow(doc, y, 'Patient ID', patientId);
  y = pdfRow(doc, y, 'Date', new Date().toLocaleString('en-IN'));
  y += 4;

  const items = [
    ['OP Consultation Fee', b.opFee], ['Surgery Fees', b.surgeryFee], ['Blood Test Fees', b.bloodFee],
    ['Scan Fees', b.scanFee], ['Pharmacy Fees', b.pharmacyFee]
  ];
  doc.setFontSize(10);
  items.forEach(([label, amt]) => {
    doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105);
    doc.text(label, 14, y);
    doc.text(pdfRs(amt), 196, y, { align: 'right' });
    doc.setDrawColor(226, 232, 240); doc.line(14, y + 2, 196, y + 2);
    y += 8;
  });
  if (getBillDiscount(b) > 0) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105);
    doc.text('Subtotal', 14, y); doc.text(pdfRs(getBillSubtotal(b)), 196, y, { align: 'right' }); y += 7;
    doc.setTextColor(5, 150, 105);
    doc.text('Discount (' + DISCOUNT_PERCENT + '% off)', 14, y); doc.text('- ' + pdfRs(getBillDiscount(b)), 196, y, { align: 'right' }); y += 8;
  }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(15, 23, 42);
  doc.text('Total Amount', 14, y + 4);
  doc.text(pdfRs(getBillTotal(b)), 196, y + 4, { align: 'right' });
  y += 16;

  doc.setFontSize(10);
  if (b.paidStatus) {
    y = pdfRow(doc, y, 'Status', 'PAID', true);
    y = pdfRow(doc, y, 'Method', b.paymentMethod);
    if (b.paymentId) y = pdfRow(doc, y, 'Payment ID', b.paymentId);
    if (b.paidAt) y = pdfRow(doc, y, 'Paid on', new Date(b.paidAt).toLocaleString('en-IN'));
  } else {
    y = pdfRow(doc, y, 'Status', 'PAYMENT PENDING', true);
  }

  pdfSave(doc, `Bill-${patientId}.pdf`);
  showToast('success', 'Bill downloaded.', 3000);
}
