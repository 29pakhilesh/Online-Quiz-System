import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadPdf(title, subtitle, rows) {
  const doc = new jsPDF();
  doc.setFillColor(35, 48, 68);
  doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, 15, 18);
  doc.setTextColor(80, 80, 80);
  doc.setFontSize(11);
  doc.text(subtitle, 15, 38);
  autoTable(doc, {
    startY: 46,
    theme: "grid",
    head: [["Question", "Selected", "Correct", "Status"]],
    body: rows,
    headStyles: { fillColor: [30, 144, 255] },
  });
  doc.save(`${title.replace(/\s+/g, "-").toLowerCase()}.pdf`);
}
