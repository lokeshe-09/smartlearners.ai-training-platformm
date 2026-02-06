/**
 * Parses a CSV string of practice questions into the question objects
 * used by the Practice Arena in Dashboard.tsx.
 *
 * CSV columns (per row):
 *   text, option_a, option_b, option_c, option_d, correct_answer,
 *   difficulty, type, concept1_title, concept1_desc, concept2_title,
 *   concept2_desc, concept3_title, concept3_desc, solution
 *
 * For DESCRIPTIVE questions: option_a..d are empty, correct_answer = 0
 * solution field uses **bold** and \n for newlines (escaped in CSV with quotes)
 */

function parseCSVRow(row: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < row.length && row[i + 1] === '"') {
          current += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        fields.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current); // last field
  return fields;
}

function splitCSVLines(text: string): string[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && i + 1 < text.length && text[i + 1] === '\n') {
        i++; // skip \r\n
      }
      if (current.trim()) {
        lines.push(current);
      }
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) {
    lines.push(current);
  }
  return lines;
}

/**
 * Parses assessments.csv into Record<number, Question[]> grouped by assessment_id.
 *
 * CSV columns: assessment_id, text, option_a, option_b, option_c, option_d, correct_answer
 */
export function parseAssessmentCSV(csvText: string): Record<number, { id: number; text: string; options: string[]; correctAnswer: number }[]> {
  const lines = splitCSVLines(csvText);
  const dataLines = lines.slice(1); // skip header

  const grouped: Record<number, { id: number; text: string; options: string[]; correctAnswer: number }[]> = {};
  const counters: Record<number, number> = {};

  dataLines.forEach((line) => {
    const fields = parseCSVRow(line);
    const assessmentId = parseInt(fields[0] || '0', 10);
    const text = fields[1] || '';
    const options = [fields[2] || '', fields[3] || '', fields[4] || '', fields[5] || ''];
    const correctAnswer = parseInt(fields[6] || '0', 10);

    if (!grouped[assessmentId]) {
      grouped[assessmentId] = [];
      counters[assessmentId] = 0;
    }
    counters[assessmentId]++;

    grouped[assessmentId].push({
      id: counters[assessmentId],
      text,
      options,
      correctAnswer,
    });
  });

  return grouped;
}

export function parseQuestionCSV(csvText: string, domain: string) {
  const lines = splitCSVLines(csvText);
  // Skip header row
  const dataLines = lines.slice(1);

  return dataLines.map((line, index) => {
    const fields = parseCSVRow(line);

    const text = fields[0] || '';
    const optA = fields[1] || '';
    const optB = fields[2] || '';
    const optC = fields[3] || '';
    const optD = fields[4] || '';
    const correctAnswer = parseInt(fields[5] || '0', 10);
    const difficulty = fields[6] || 'MEDIUM';
    const type = fields[7] || 'MCQ';
    const c1Title = fields[8] || '';
    const c1Desc = fields[9] || '';
    const c2Title = fields[10] || '';
    const c2Desc = fields[11] || '';
    const c3Title = fields[12] || '';
    const c3Desc = fields[13] || '';
    // Convert literal \n sequences to actual newlines
    const solution = (fields[14] || '').replace(/\\n/g, '\n');

    const options =
      type === 'DESCRIPTIVE' ? [] : [optA, optB, optC, optD];

    const concepts = [
      { title: c1Title, desc: c1Desc },
      { title: c2Title, desc: c2Desc },
      { title: c3Title, desc: c3Desc },
    ].filter((c) => c.title);

    return {
      id: index + 1,
      text,
      options,
      correctAnswer,
      difficulty,
      type,
      concepts,
      solution,
      domain,
      status: 'unattempted' as 'unattempted' | 'correct' | 'incorrect',
    };
  });
}
