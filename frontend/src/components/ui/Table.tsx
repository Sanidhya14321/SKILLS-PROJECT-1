import type { ReactNode } from 'react';

interface TableProps {
  headers: string[];
  rows: Array<Array<ReactNode>>;
}

export function Table({ headers, rows }: TableProps): JSX.Element {
  return (
    <div style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header} style={{ textAlign: 'left', padding: '14px 16px', fontFamily: 'var(--font-body)', fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} style={{ padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
