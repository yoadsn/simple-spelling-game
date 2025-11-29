import React from 'react';

interface VirtualInputProps {
  onLetterClick: (letter: string) => void;
  disabled?: boolean;
}

export const VirtualInput: React.FC<VirtualInputProps> = ({ onLetterClick, disabled = false }) => {
  const hebrewLayout = [
    ['/', "'", 'ק', 'ר', 'א', 'ט', 'ו', 'ן', 'ם', 'פ', ']'],
    ['ש', 'ד', 'ג', 'כ', 'ע', 'י', 'ח', 'ל', 'ך', 'ף'],
    ['ז', 'ס', 'ב', 'ה', 'נ', 'מ', 'צ', 'ת', 'ץ']
  ];

  const keyWidth = 70;
  const keyHeight = 60;
  const gap = 10;
  const rowYs = [20, 100, 180];
  const rowXStarts = [20, 35, 50];

  return (
    <div className="w-full px-2 mt-4 flex justify-center">
      <svg className="w-full max-w-5xl aspect-[10/3] border-none" viewBox="0 0 1000 260">
        {hebrewLayout.map((row, rowIndex) => {
          const y = rowYs[rowIndex];
          const xStart = rowXStarts[rowIndex];
          return row.map((letter, colIndex) => {
            const x = xStart + colIndex * (keyWidth + gap);
            const isHebrew = /[\u0590-\u05FF]/.test(letter);
            if (isHebrew) {
              return (
                <g
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => !disabled && onLetterClick(letter)}
                  className={disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                >
                  <rect
                    x={x}
                    y={y}
                    width={keyWidth}
                    height={keyHeight}
                    fill={disabled ? '#374151' : '#1e293b'}
                    stroke="#475569"
                    strokeWidth="2"
                    rx="8"
                    className={disabled ? '' : 'hover:fill-slate-700 transition-colors'}
                  />
                  <text
                    x={x + keyWidth / 2}
                    y={y + keyHeight / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="42"
                    fill="white"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    {letter}
                  </text>
                </g>
              );
            } else {
              return (
                <rect
                  key={`${rowIndex}-${colIndex}`}
                  x={x}
                  y={y}
                  width={keyWidth}
                  height={keyHeight}
                  fill={disabled ? '#374151' : '#1e293b'}
                  stroke="#475569"
                  strokeWidth="2"
                  rx="8"
                />
              );
            }
          });
        })}
      </svg>
    </div>
  );
};