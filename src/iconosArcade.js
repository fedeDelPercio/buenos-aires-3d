const paths = {
  punch:
    'M3 13V7a2 2 0 014 0v4-6a2 2 0 014 0v6-7a2 2 0 014 0v7-5a2 2 0 014 0v5h-7a2 2 0 000 4h3l-1 3m5-7q3 2 0 6l-3 4H7l-3-5Z M7 18h7',
  blade: 'M5 13l6 6M7 15l-5 5 2 2 5-5M7 14 17 4l5-2c-1 6-3 8-6 11l-5 5m0-4 6-6',
  orb: 'M8 8V3h8l4 5 1 6M9 6H5a2 2 0 110-4h3m6 3v3M4 15a7 7 0 1014 0 7 7 0 10-14 0Zm2-4h10m-9 7h8',
}
export function iconoArcade(kind) {
  return (
    '<svg class="skill-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[kind] + '"/></svg>'
  )
}
