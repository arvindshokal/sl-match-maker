import sharp from 'sharp';
import { Match } from '../models/Match.js';
import { Team } from '../models/Team.js';
import { Member } from '../models/Member.js';
import { ensureAdminCompany } from '../utils/companyScope.js';

function formatDateTime(date) {
  return new Date(date).toLocaleString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function teamPlayerLabels(team, byId) {
  const captainId = team.captainId?.toString();
  return team.memberIds
    .map((mid) => {
      const member = byId.get(mid.toString());
      if (!member) return null;
      const isCaptain = captainId === mid.toString();
      return { name: member.name, isCaptain };
    })
    .filter(Boolean);
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Rough Helvetica glyph-width estimate — good enough to size the canvas to content. */
function textWidth(str, fontSize, bold = false) {
  return String(str).length * fontSize * (bold ? 0.58 : 0.52);
}

export async function exportMatchImage(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const match = await Match.findOne({ _id: req.params.id, companyId });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const teams = await Team.find({ matchId: match._id }).sort({ createdAt: 1 });
    if (teams.length < 2) {
      return res.status(400).json({
        error: 'Generate teams before exporting an image',
      });
    }

    const memberIds = [
      ...new Set(teams.flatMap((t) => t.memberIds.map((id) => id.toString()))),
    ];
    const members = await Member.find({ _id: { $in: memberIds }, companyId });
    const byId = new Map(members.map((m) => [m._id.toString(), m]));

    const leftTeam = teams[0];
    const rightTeam = teams[1];
    const leftRows = teamPlayerLabels(leftTeam, byId);
    const rightRows = teamPlayerLabels(rightTeam, byId);
    const rowCount = Math.max(leftRows.length, rightRows.length, 1);

    // Compact, content-sized layout — column widths and canvas are derived from the
    // actual text, so nothing is clipped and there's no wasted margin.
    const rowLabel = (row, i) => `${i + 1}. ${row.name}${row.isCaptain ? ' (C)' : ''}`;
    const colContentWidth = (team, rows) => {
      const headerW = textWidth(team.name, 12, true);
      const rowsW = rows.reduce(
        (max, row, i) => Math.max(max, textWidth(rowLabel(row, i), 11, row.isCaptain)),
        0
      );
      return Math.max(headerW, rowsW) + 20; // 10px padding each side
    };

    const padding = 12;
    const leftColWidth = colContentWidth(leftTeam, leftRows);
    const rightColWidth = colContentWidth(rightTeam, rightRows);
    const tableWidth = leftColWidth + rightColWidth;

    const titleH = 34;
    const subtitleH = 20;
    const headerH = 26;
    const rowH = 22;
    const footerH = 22;

    const titleWidth = textWidth(match.title, 16, true) + padding * 2;
    const subtitleWidth = textWidth(formatDateTime(match.matchDate), 10) + padding * 2;
    const width = Math.ceil(Math.max(tableWidth, titleWidth, subtitleWidth));

    // Center the (possibly narrower) table within a canvas widened to fit the title.
    const tableX = (width - tableWidth) / 2;
    const leftX = tableX;
    const rightX = tableX + leftColWidth;

    const tableTop = titleH + subtitleH;
    const tableHeight = headerH + rowCount * rowH;
    const height = tableTop + tableHeight + footerH;

    const parts = [];
    parts.push(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Helvetica, Arial, sans-serif">`
    );
    parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF"/>`);

    // Title + subtitle
    parts.push(
      `<text x="${width / 2}" y="${titleH / 2 + 6}" text-anchor="middle" font-size="16" font-weight="bold" fill="#1F2A1D">${esc(
        match.title
      )}</text>`
    );
    parts.push(
      `<text x="${width / 2}" y="${titleH + subtitleH / 2 + 4}" text-anchor="middle" font-size="10" fill="#5C6B57">${esc(
        formatDateTime(match.matchDate)
      )}</text>`
    );

    // Header background
    parts.push(
      `<rect x="${tableX}" y="${tableTop}" width="${tableWidth}" height="${headerH}" fill="#EEF3E4"/>`
    );

    // Row separators
    for (let i = 0; i <= rowCount; i++) {
      const ly = tableTop + headerH + i * rowH;
      parts.push(
        `<line x1="${tableX}" y1="${ly}" x2="${tableX + tableWidth}" y2="${ly}" stroke="#D8DFC9" stroke-width="0.5"/>`
      );
    }

    // Outer border + column divider
    parts.push(
      `<rect x="${tableX + 0.5}" y="${tableTop + 0.5}" width="${tableWidth - 1}" height="${
        tableHeight - 1
      }" fill="none" stroke="#1F2A1D" stroke-width="1.25"/>`
    );
    parts.push(
      `<line x1="${rightX}" y1="${tableTop}" x2="${rightX}" y2="${
        tableTop + tableHeight
      }" stroke="#1F2A1D" stroke-width="1.25"/>`
    );
    parts.push(
      `<line x1="${tableX}" y1="${tableTop + headerH}" x2="${tableX + tableWidth}" y2="${
        tableTop + headerH
      }" stroke="#1F2A1D" stroke-width="1.25"/>`
    );

    // Team headers
    parts.push(
      `<text x="${leftX + leftColWidth / 2}" y="${
        tableTop + headerH / 2 + 4
      }" text-anchor="middle" font-size="12" font-weight="bold" fill="#1F2A1D">${esc(
        leftTeam.name
      )}</text>`
    );
    parts.push(
      `<text x="${rightX + rightColWidth / 2}" y="${
        tableTop + headerH / 2 + 4
      }" text-anchor="middle" font-size="12" font-weight="bold" fill="#1F2A1D">${esc(
        rightTeam.name
      )}</text>`
    );

    // Player rows
    for (let i = 0; i < rowCount; i++) {
      const rowTop = tableTop + headerH + i * rowH;
      const textY = rowTop + rowH / 2 + 4;

      const left = leftRows[i];
      const right = rightRows[i];

      if (left) {
        parts.push(
          `<text x="${leftX + 10}" y="${textY}" font-size="11" font-weight="${
            left.isCaptain ? 'bold' : 'normal'
          }" fill="#1F2A1D">${esc(`${i + 1}. ${left.name}${left.isCaptain ? ' (C)' : ''}`)}</text>`
        );
      }
      if (right) {
        parts.push(
          `<text x="${rightX + 10}" y="${textY}" font-size="11" font-weight="${
            right.isCaptain ? 'bold' : 'normal'
          }" fill="#1F2A1D">${esc(`${i + 1}. ${right.name}${right.isCaptain ? ' (C)' : ''}`)}</text>`
        );
      }
    }

    // Footer
    parts.push(
      `<text x="${width / 2}" y="${
        tableTop + tableHeight + footerH / 2 + 4
      }" text-anchor="middle" font-size="8" fill="#726E63">SL Match Maker</text>`
    );

    parts.push('</svg>');

    const svg = parts.join('');
    // Render at 2x density so text stays crisp in the rasterized PNG.
    const png = await sharp(Buffer.from(svg), { density: 144 }).png().toBuffer();

    const filename = `${match.title.replace(/[^\w\-]+/g, '_')}_teams.png`;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(png);
  } catch (err) {
    next(err);
  }
}
