const paths = {
  punch:
    'M3 13V7a2 2 0 014 0v4-6a2 2 0 014 0v6-7a2 2 0 014 0v7-5a2 2 0 014 0v5h-7a2 2 0 000 4h3l-1 3m5-7q3 2 0 6l-3 4H7l-3-5Z M7 18h7',
  blade: 'M3 21l5-5m-3-1 4 4m-2-4L18 4l4-2-2 7-10 8M12 13l6-6M4 18l2 2',
  orb: 'M12 3a9 9 0 110 18a9 9 0 010-18Zm0 5a4 4 0 110 8a4 4 0 010-8ZM3 10C-3 17 4 19 15 14S24 4 19 6M11 3l1 3m5 12 1 1',
}
export function iconoArcade(kind) {
  return (
    '<svg class="skill-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[kind] + '"/></svg>'
  )
}
