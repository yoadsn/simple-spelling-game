import fs from 'fs';

/**
 * The CSV was downloaded from BigQuery using:
SELECT
  term AS word,
  SUM(r.term_frequency) AS count
FROM
  `bigquery-public-data.google_books_ngrams_2020.heb_*`,
  UNNEST(years) AS r -- "משטח" את המערך של השנים
WHERE
  -- סינון קריטי: רק מילים שמכילות אותיות עבריות בלבד
  -- זה מסנן מספרים, סימני פיסוק, ומילים באנגלית שנכנסו לטקסטים
  REGEXP_CONTAINS(term, r'^[א-ת]+$')
GROUP BY
  1
ORDER BY
  2 DESC
LIMIT
  100000
 */

// Configuration
const INPUT_FILE = 'data/hebrew_top_100k.csv'; // The file you downloaded from BigQuery
const OUTPUT_FILE = 'data/hebrew_frequency_normalized.json';

try {
    const rawData = fs.readFileSync(INPUT_FILE, 'utf-8');
    const lines = rawData.split('\n');

    let maxCount = 0;
    const tempMap = new Map();

    // Pass 1: Parse and find Max Count
    console.log("Reading CSV...");
    lines.forEach((line, index) => {
        // Skip header if it exists
        if (index === 0 && line.includes('word')) return;
        if (!line.trim()) return;

        const parts = line.split(',');
        const word = parts[0];
        const count = parseInt(parts[1], 10);

        if (word && !isNaN(count)) {
            tempMap.set(word, count);
            if (count > maxCount) maxCount = count;
        }
    });

    console.log(`Found ${tempMap.size} words. Max count is: ${maxCount}`);

    // Pass 2: Normalize to 0.0 - 1.0 scale using Log10
    // Formula: score = log(word_count) / log(max_count)
    const normalizedMap = {};
    const maxLog = Math.log10(maxCount);

    for (const [word, count] of tempMap.entries()) {
        // We use Log10 because frequency distributions are exponential.
        // This compresses "50 million" and "5000" into a comparable range.
        const logVal = Math.log10(count);

        // Result is between 0.0 and 1.0
        // (1.0 = most popular word, ~0.4 = 100,000th word)
        let score = logVal / maxLog;

        // Round to 4 decimals to save space in JSON
        normalizedMap[word] = Number(score.toFixed(4));
    }

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(normalizedMap));
    console.log(`Success! Written normalized map to ${OUTPUT_FILE}`);

} catch (err) {
    console.error("Error processing file:", err);
}