const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],el=id=>document.getElementById(id)
const icons={
bones:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 8v7m-8-5 8 2 8-2m-13 11 5-6 5 6',
prev:'M5 5v14M19 5 9 12l10 7z',next:'M19 5v14M5 5l10 7-10 7z',
compare:'M3 4h18v16H3z M12 4v16 M6 12h3m6 0h3',
swap:'M3 8h17l-4-4 M21 16H4l4 4',
scale:'M3 6h18v12H3z M7 6v5m5-5v3m5-3v5',
subject:'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1v-4M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 18a5 5 0 0 1 10 0',
film:'M3 6h12v12H3z M15 10l6-3v10l-6-3',
download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
file:'M14 2H5v20h14V7z M14 2v6h5M9 12h6m-6 4h4',
folder:'M3 18V5q0-1 1-1h5l2 3h8q1 0 1 1v2M3 19h16l3-9H6z',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3q-2 1-2 2.7M12 17v.2',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6m0-10v.3',
settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
cube:'M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
focus:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5 M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
minus:'M5 12h14',plus:'M5 12h14M12 5v14',full:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
reset:'M3.5 10a8.7 8.7 0 1 1 1 7M3 4v6h6',camera:'M3 7h4l2-3h6l2 3h4q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V8q0-1 1-1M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
pipette:'M14 6l4-4 4 4-4 4M11 5l8 8M12 7l-9 9-1 6 6-1 9-9',x:'M6 6l12 12M6 18 18 6',play:'M6 4v16l14-8z',pause:'M8 5v14m8-14v14',
wire:'M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M3 17l9-5M21 17l-9-5M12 2v10M3 7l9 15 9-15z',
solid:'<path fill="currentColor" stroke="none" d="M12 1 22 6.5 12 12 2 6.5Z"/><path fill="currentColor" opacity=".55" stroke="none" d="M2 8 11.3 13.2V23L2 17.5Z"/><path fill="currentColor" opacity=".8" stroke="none" d="M22 8 12.7 13.2V23L22 17.5Z"/>',
material:'<defs><radialGradient id="orb" cx=".32" cy=".26" r=".75"><stop stop-color="white"/><stop offset=".52" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".15"/></radialGradient></defs><circle cx="12" cy="12" r="10" fill="url(#orb)" stroke-width=".8"/>'
}
for(const [i,key] of ['left','right','wheel'].entries())icons[key]='<rect x="5" y="2" width="14" height="20" rx="7"/>'+(i<2?'<path d="M5 10h14M12 2v8"/><path fill="currentColor" d="'+(i?'M12 3q6 0 6 6h-6z':'M12 3q-6 0-6 6h6z')+'"/>':'<path d="M12 6v4" stroke-width="3"/>')
function icon(key){const p=icons[key];return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+(p.startsWith('<')?p:'<path d="'+p+'"/>')+'</svg>'}
all('[data-i]').forEach(e=>{if(e.tagName==='I')e.outerHTML=icon(e.dataset.i);else e.insertAdjacentHTML('afterbegin',icon(e.dataset.i))})
