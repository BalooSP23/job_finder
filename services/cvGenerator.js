const PDFDocument = require('pdfkit');

const COLORS = {
  modern: {
    primary: '#1a365d',
    secondary: '#2b6cb0',
    accent: '#3182ce',
    text: '#2d3748',
    lightText: '#718096',
    bg: '#ffffff',
    sectionBg: '#ebf8ff',
    divider: '#bee3f8'
  },
  classic: {
    primary: '#1a202c',
    secondary: '#4a5568',
    accent: '#2d3748',
    text: '#1a202c',
    lightText: '#718096',
    bg: '#ffffff',
    sectionBg: '#f7fafc',
    divider: '#e2e8f0'
  },
  aviation: {
    primary: '#1a3a5c',
    secondary: '#2c5282',
    accent: '#d69e2e',
    text: '#2d3748',
    lightText: '#718096',
    bg: '#ffffff',
    sectionBg: '#fefcbf',
    divider: '#ecc94b'
  }
};

async function generate(profileData, template = 'modern') {
  return new Promise((resolve, reject) => {
    try {
      const colors = COLORS[template] || COLORS.modern;
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 40, bottom: 40, left: 45, right: 45 },
        info: {
          Title: `CV - ${profileData.personalInfo?.firstName || ''} ${profileData.personalInfo?.lastName || ''}`,
          Author: `${profileData.personalInfo?.firstName || ''} ${profileData.personalInfo?.lastName || ''}`,
          Creator: 'JobFinder - CV Generator'
        }
      });

      const buffers = [];
      doc.on('data', chunk => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      let y = doc.page.margins.top;

      // === HEADER ===
      doc.rect(0, 0, doc.page.width, 120).fill(colors.primary);

      const name = `${profileData.personalInfo?.firstName || 'Prénom'} ${profileData.personalInfo?.lastName || 'NOM'}`;
      doc.fontSize(24).fill('#ffffff').text(name.toUpperCase(), 45, 30, { width: pageWidth });

      const title = profileData.title || 'Chef de Piste Hélicoptère';
      doc.fontSize(13).fill(colors.divider).text(title, 45, 60, { width: pageWidth });

      // Contact line
      const contactParts = [];
      if (profileData.personalInfo?.email) contactParts.push(profileData.personalInfo.email);
      if (profileData.personalInfo?.phone) contactParts.push(profileData.personalInfo.phone);
      if (profileData.personalInfo?.city) {
        const loc = profileData.personalInfo.city + (profileData.personalInfo.country ? `, ${profileData.personalInfo.country}` : '');
        contactParts.push(loc);
      }
      if (profileData.personalInfo?.linkedIn) contactParts.push(profileData.personalInfo.linkedIn);

      if (contactParts.length > 0) {
        doc.fontSize(9).fill('#cbd5e0').text(contactParts.join('  |  '), 45, 85, { width: pageWidth });
      }

      y = 140;

      // === SUMMARY ===
      if (profileData.summary) {
        y = drawSection(doc, 'PROFIL PROFESSIONNEL', y, pageWidth, colors);
        doc.fontSize(10).fill(colors.text).text(profileData.summary, 45, y, {
          width: pageWidth,
          lineGap: 3
        });
        y = doc.y + 15;
      }

      // === EXPERIENCE ===
      if (profileData.experiences?.length > 0) {
        y = drawSection(doc, 'EXPÉRIENCE PROFESSIONNELLE', y, pageWidth, colors);

        for (const exp of profileData.experiences) {
          if (y > 700) {
            doc.addPage();
            y = doc.page.margins.top;
          }

          doc.fontSize(11).fill(colors.secondary).font('Helvetica-Bold')
            .text(exp.title || 'Poste', 45, y, { width: pageWidth });
          y = doc.y + 2;

          const company = exp.company || '';
          const period = [exp.startDate, exp.endDate || 'Présent'].filter(Boolean).join(' - ');
          const location = exp.location || '';
          const subline = [company, location, period].filter(Boolean).join('  •  ');

          doc.fontSize(9).fill(colors.lightText).font('Helvetica')
            .text(subline, 45, y, { width: pageWidth });
          y = doc.y + 5;

          if (exp.description) {
            const lines = exp.description.split('\n').filter(l => l.trim());
            for (const line of lines) {
              const bullet = line.startsWith('-') || line.startsWith('•') ? line : `• ${line}`;
              doc.fontSize(9.5).fill(colors.text).font('Helvetica')
                .text(bullet, 55, y, { width: pageWidth - 10, lineGap: 2 });
              y = doc.y + 2;
            }
          }
          y += 10;
        }
      }

      // === EDUCATION ===
      if (profileData.education?.length > 0) {
        if (y > 680) { doc.addPage(); y = doc.page.margins.top; }
        y = drawSection(doc, 'FORMATION', y, pageWidth, colors);

        for (const edu of profileData.education) {
          doc.fontSize(11).fill(colors.secondary).font('Helvetica-Bold')
            .text(edu.degree || edu.title || 'Diplôme', 45, y, { width: pageWidth });
          y = doc.y + 2;

          const subline = [edu.school, edu.year].filter(Boolean).join('  •  ');
          doc.fontSize(9).fill(colors.lightText).font('Helvetica')
            .text(subline, 45, y, { width: pageWidth });
          y = doc.y + 8;
        }
      }

      // === CERTIFICATIONS ===
      if (profileData.skills?.certifications?.length > 0) {
        if (y > 680) { doc.addPage(); y = doc.page.margins.top; }
        y = drawSection(doc, 'CERTIFICATIONS & HABILITATIONS', y, pageWidth, colors);

        for (const cert of profileData.skills.certifications) {
          doc.fontSize(9.5).fill(colors.text).font('Helvetica')
            .text(`• ${cert}`, 55, y, { width: pageWidth - 10 });
          y = doc.y + 3;
        }
        y += 8;
      }

      // === SKILLS ===
      if (y > 680) { doc.addPage(); y = doc.page.margins.top; }
      y = drawSection(doc, 'COMPÉTENCES', y, pageWidth, colors);

      if (profileData.skills?.technical?.length > 0) {
        doc.fontSize(9.5).fill(colors.secondary).font('Helvetica-Bold')
          .text('Techniques :', 45, y);
        y = doc.y + 2;
        doc.fontSize(9).fill(colors.text).font('Helvetica')
          .text(profileData.skills.technical.join('  •  '), 55, y, { width: pageWidth - 10 });
        y = doc.y + 8;
      }

      if (profileData.skills?.software?.length > 0) {
        doc.fontSize(9.5).fill(colors.secondary).font('Helvetica-Bold')
          .text('Logiciels & Outils :', 45, y);
        y = doc.y + 2;
        doc.fontSize(9).fill(colors.text).font('Helvetica')
          .text(profileData.skills.software.join('  •  '), 55, y, { width: pageWidth - 10 });
        y = doc.y + 8;
      }

      // === LANGUAGES ===
      if (profileData.skills?.languages?.length > 0) {
        if (y > 700) { doc.addPage(); y = doc.page.margins.top; }
        y = drawSection(doc, 'LANGUES', y, pageWidth, colors);

        for (const lang of profileData.skills.languages) {
          doc.fontSize(9.5).fill(colors.text).font('Helvetica')
            .text(`• ${lang}`, 55, y, { width: pageWidth - 10 });
          y = doc.y + 3;
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function drawSection(doc, title, y, pageWidth, colors) {
  y += 5;
  doc.rect(45, y, pageWidth, 0.5).fill(colors.divider);
  y += 8;
  doc.fontSize(11).fill(colors.primary).font('Helvetica-Bold')
    .text(title, 45, y, { width: pageWidth });
  y = doc.y + 8;
  doc.font('Helvetica');
  return y;
}

module.exports = { generate };
