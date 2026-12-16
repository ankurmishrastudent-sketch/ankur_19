import type { PortfolioData } from '../src/types/portfolio.ts';

function escapePdfText(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function buildResumePdfBuffer(data: PortfolioData): Buffer {
  const pages: string[][] = [[]];
  let currentPage = pages[0];
  let y = 755;

  const ensureSpace = (needed: number) => {
    if (y - needed < 54) {
      currentPage = [];
      pages.push(currentPage);
      y = 755;
    }
  };

  const drawText = (
    text: string,
    x: number,
    size: number,
    font: 'F1' | 'F2' = 'F1',
    rgb: [number, number, number] = [0.08, 0.1, 0.14]
  ) => {
    currentPage.push(
      `BT /${font} ${size} Tf ${rgb[0].toFixed(2)} ${rgb[1].toFixed(2)} ${rgb[2].toFixed(2)} rg 1 0 0 1 ${x} ${y} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  const drawRule = (yPos: number) => {
    currentPage.push(`0.82 0.85 0.89 RG 0.7 w 48 ${yPos} m 564 ${yPos} l S`);
  };

  // Header
  drawText(data.profile.fullName.toUpperCase(), 48, 20, 'F2', [0.05, 0.06, 0.08]);
  y -= 18;
  drawText(`${data.profile.headline} | ${data.profile.institution}`, 48, 11, 'F2', [0.55, 0.43, 0.20]);
  y -= 15;
  drawText(
    `${data.contact.phone}  |  ${data.contact.email}  |  ${data.contact.location}`,
    48,
    9.5,
    'F1',
    [0.32, 0.34, 0.39]
  );
  y -= 13;
  drawText(
    `LinkedIn: ${data.contact.linkedinHandle} (${data.contact.linkedinUrl})`,
    48,
    8.5,
    'F1',
    [0.32, 0.34, 0.39]
  );
  y -= 10;
  drawRule(y);
  y -= 18;

  // Profile Summary
  drawText('PROFILE SUMMARY', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
  y -= 14;
  for (const line of wrapText(data.profile.introduction, 94)) {
    ensureSpace(14);
    drawText(line, 48, 9.5, 'F1', [0.15, 0.17, 0.21]);
    y -= 12.5;
  }
  if (data.profile.careerObjectives) {
    y -= 4;
    for (const line of wrapText(`Objective: ${data.profile.careerObjectives}`, 94)) {
      ensureSpace(14);
      drawText(line, 48, 9, 'F1', [0.22, 0.25, 0.30]);
      y -= 12;
    }
  }
  y -= 8;

  // Education
  ensureSpace(44);
  drawText('EDUCATION', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
  y -= 4;
  drawRule(y);
  y -= 14;
  for (const edu of data.education) {
    ensureSpace(36);
    drawText(edu.institution, 48, 10, 'F2', [0.06, 0.08, 0.11]);
    drawText(edu.period, 455, 9.5, 'F1', [0.32, 0.34, 0.39]);
    y -= 13;
    drawText(edu.degree, 48, 9.5, 'F1', [0.22, 0.24, 0.29]);
    y -= 15;
  }
  y -= 4;

  // Projects & Initiatives
  if (Array.isArray(data.projects) && data.projects.length > 0) {
    ensureSpace(44);
    drawText('PROJECTS & CASE STUDIES', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
    y -= 4;
    drawRule(y);
    y -= 14;
    for (const proj of data.projects) {
      ensureSpace(34);
      drawText(`${proj.title}`, 48, 9.5, 'F2', [0.08, 0.10, 0.14]);
      drawText(proj.period || proj.status || '', 470, 9, 'F1', [0.35, 0.37, 0.42]);
      y -= 12.5;
      for (const line of wrapText(proj.description, 92).slice(0, 2)) {
        ensureSpace(12);
        drawText(line, 56, 8.8, 'F1', [0.25, 0.28, 0.33]);
        y -= 11.5;
      }
      y -= 3;
    }
    y -= 4;
  }

  // Skills
  ensureSpace(44);
  drawText('SKILLS & CORE FOCUS AREAS', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
  y -= 4;
  drawRule(y);
  y -= 14;
  const skillNames = data.skills.map((s) => s.name).join('  |  ');
  for (const line of wrapText(skillNames, 94)) {
    ensureSpace(15);
    drawText(line, 48, 9.2, 'F1', [0.12, 0.14, 0.18]);
    y -= 12.5;
  }
  y -= 6;

  // Learning Journey
  if (Array.isArray(data.journey) && data.journey.length > 0) {
    ensureSpace(44);
    drawText('ACADEMIC JOURNEY & COURSEWORK', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
    y -= 4;
    drawRule(y);
    y -= 14;
    for (const step of data.journey.slice(0, 6)) {
      ensureSpace(26);
      drawText(`- ${step.title} (${step.category})`, 48, 9.3, 'F2', [0.10, 0.12, 0.16]);
      drawText(step.period || '', 470, 8.8, 'F1', [0.35, 0.37, 0.42]);
      y -= 12.5;
      if (step.description) {
        for (const line of wrapText(step.description, 92).slice(0, 2)) {
          ensureSpace(12);
          drawText(line, 56, 8.6, 'F1', [0.25, 0.28, 0.33]);
          y -= 11;
        }
      }
    }
    y -= 6;
  }

  // Leadership & Achievements
  if (Array.isArray(data.leadership) && data.leadership.length > 0) {
    ensureSpace(40);
    drawText('EXPERIENCE, LEADERSHIP & ACHIEVEMENTS', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
    y -= 4;
    drawRule(y);
    y -= 14;
    for (const item of data.leadership) {
      ensureSpace(26);
      drawText(`- ${item.title} (${item.context})`, 48, 9.5, 'F2', [0.10, 0.12, 0.16]);
      y -= 12.5;
      if (item.description) {
        for (const line of wrapText(item.description, 92).slice(0, 2)) {
          ensureSpace(12);
          drawText(line, 56, 8.6, 'F1', [0.25, 0.28, 0.33]);
          y -= 11;
        }
      }
    }
    y -= 6;
  }

  // Languages
  ensureSpace(34);
  drawText('LANGUAGES', 48, 10.5, 'F2', [0.55, 0.43, 0.20]);
  y -= 4;
  drawRule(y);
  y -= 14;
  drawText('Hindi  |  English', 48, 9.3, 'F1', [0.12, 0.14, 0.18]);
  y -= 16;

  // LinkedIn & FlipLink Credentials Note
  ensureSpace(28);
  drawText(
    `LinkedIn: ${data.contact.linkedinUrl}  |  FlipLink CV: ${data.contact.cvFlipLinkUrl || ''}`,
    48,
    8.5,
    'F1',
    [0.3, 0.35, 0.42]
  );

  // Multi-page PDF object assembler
  const objects: string[] = [];
  const pageObjNums: number[] = [];
  // Obj 1: Catalog, Obj 2: Pages, Obj 3: Helvetica, Obj 4: Helvetica-Bold
  const fontRegularNum = 3;
  const fontBoldNum = 4;
  let nextObjNum = 5;

  const pagePairs: { pageNum: number; streamNum: number; streamContent: string }[] = [];
  for (const pageOps of pages) {
    const pageNum = nextObjNum++;
    const streamNum = nextObjNum++;
    pageObjNums.push(pageNum);
    pagePairs.push({ pageNum, streamNum, streamContent: pageOps.join('\n') });
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`
  );
  objects.push(`${fontRegularNum} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  objects.push(`${fontBoldNum} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);

  for (const pair of pagePairs) {
    objects.push(
      `${pair.pageNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${pair.streamNum} 0 R /Resources << /Font << /F1 ${fontRegularNum} 0 R /F2 ${fontBoldNum} 0 R >> >> >>\nendobj\n`
    );
    objects.push(
      `${pair.streamNum} 0 obj\n<< /Length ${Buffer.byteLength(pair.streamContent, 'utf8')} >>\nstream\n${pair.streamContent}\nendstream\nendobj\n`
    );
  }

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
