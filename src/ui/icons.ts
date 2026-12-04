// One icon set for the whole game: 24-unit grid, solid shapes, drawn in the text colour.
// Line icons share one stroke weight so they sit with the solid ones.
const line='fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"'
const shapes={
 heart:'<path d="M12 21C5 15.5 2 12.3 2 8.4 2 5.4 4.3 3 7.2 3c1.9 0 3.6 1 4.8 2.7C13.2 4 14.9 3 16.8 3 19.7 3 22 5.4 22 8.4c0 3.9-3 7.1-10 12.6z"/>',
 play:'<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12.4-7.5a1 1 0 0 0 0-1.8L8.5 3.6A1 1 0 0 0 7 4.5z"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1.6"/><rect x="14" y="4" width="5" height="16" rx="1.6"/>',
 back:`<path d="M15 4 7 12l8 8" ${line}/>`,
 next:`<path d="M9 4l8 8-8 8" ${line}/>`,
 go:`<path d="M5 12h13M12.5 5.5 19 12l-6.500 6.500" ${line}/>`,
 check:`<path d="M5 12.500 10 17.500 19.500 7" ${line}/>`,
 bolt:'<path d="M13.5 2 4 13.5h6L9 22l10-12.5h-6.2z"/>',
 bat:'<path d="M4.200 19.800a1.600 1.600 0 0 1 0-2.300l2-2 2.300 2.300-2 2a1.600 1.600 0 0 1-2.300 0z"/><path d="M7.400 14.300 15.600 4.900a3.200 3.200 0 0 1 4.600-.200 3.200 3.200 0 0 1-.200 4.600L9.700 16.600z"/>',
 bunt:`<circle cx="12" cy="6.500" r="4"/><path d="M12 12.500v4.500M8.800 14.600 12 17.800l3.200-3.200" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><rect x="4.500" y="19.500" width="15" height="2.800" rx="1.400"/>`,
 gear:'<path fill-rule="evenodd" d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.700v-3.400l2.600-.500.800-1.900-1.500-2.200 2.400-2.400 2.200 1.500 1.900-.800zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z"/>',
 trophy:'<path fill-rule="evenodd" d="M7 3h10v2h3v3a4 4 0 0 1-3.600 4A5 5 0 0 1 13.300 15.800V18H16v3H8v-3h2.700v-2.200A5 5 0 0 1 7.600 12 4 4 0 0 1 4 8V5h3zm0 4H6v1a2 2 0 0 0 1 1.700zm10 0v2.700A2 2 0 0 0 18 8V7z"/>',
 timer:'<path fill-rule="evenodd" d="M9 1.500h6V4h-1.700v1.200a8.500 8.500 0 1 1-2.600 0V4H9zm3 6.300a5.700 5.700 0 1 0 0 11.400 5.700 5.700 0 0 0 0-11.400zm-1.200 1.700h2.400v4.800h-2.400z"/>',
 speed:'<path fill-rule="evenodd" d="M12 4a10 10 0 0 1 10 10c0 1.500-.300 2.900-.900 4.200H2.900A10 10 0 0 1 12 4zm0 3.200a6.800 6.800 0 0 0-6.800 6.800c0 .400 0 .800.100 1.200h5.100l5.200-5.900 1.600 1.400-4 4.500h5.500c.100-.400.100-.800.100-1.200A6.800 6.800 0 0 0 12 7.200z"/>',
 lock:'<path fill-rule="evenodd" d="M7 10V7a5 5 0 0 1 10 0v3h1.500A1.500 1.500 0 0 1 20 11.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 20.500v-9A1.500 1.500 0 0 1 5.500 10zm2.600 0h4.800V7a2.400 2.400 0 0 0-4.800 0z"/>',
 star:'<path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z"/>',
 cpu:'<path fill-rule="evenodd" d="M9 2h2v3h2V2h2v3h2a2 2 0 0 1 2 2v2h3v2h-3v2h3v2h-3v2a2 2 0 0 1-2 2h-2v3h-2v-3h-2v3H9v-3H7a2 2 0 0 1-2-2v-2H2v-2h3v-2H2V9h3V7a2 2 0 0 1 2-2h2zm0 7v6h6V9z"/>',
 user:'<circle cx="12" cy="8" r="4.500"/><path d="M3.500 21a8.500 8.500 0 0 1 17 0z"/>',
 users:'<circle cx="8.500" cy="8.500" r="3.800"/><path d="M1.500 20a7 7 0 0 1 14 0z"/><circle cx="17" cy="9.500" r="3"/><path d="M17 14.500a5.500 5.500 0 0 1 5.500 5.500h-5a9 9 0 0 0-2.600-5.100 5.500 5.500 0 0 1 2.100-.400z"/>',
 pad:'<path fill-rule="evenodd" d="M7 6h10a5 5 0 0 1 5 5l-.800 6a2.600 2.600 0 0 1-4.600 1.300L15 16H9l-1.600 2.300A2.600 2.600 0 0 1 2.800 17L2 11a5 5 0 0 1 5-5zm0 3v1.500H5.500v2H7V14h2v-1.500h1.500v-2H9V9zm8.500.300a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800zm2.700 2.600a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z"/>',
 keys:'<path fill-rule="evenodd" d="M3.500 5h17A1.500 1.500 0 0 1 22 6.500v11a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 17.500v-11A1.500 1.500 0 0 1 3.500 5zM5 8v2.200h2.200V8zm3.900 0v2.200h2.200V8zm3.900 0v2.200H15V8zm3.900 0v2.200h2.200V8zM5 11.900v2.200h2.200v-2.200zm3.900 0v2.200h2.200v-2.200zm3.900 0v2.200H15v-2.200zm3.900 0v2.200h2.200v-2.200zM7.500 15.500v1.800h9v-1.800z"/>',
 sound:'<path d="M3 9h4l5-4.500v15L7 15H3z"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18 5.500a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
 restart:'<path d="M19.500 12a7.500 7.500 0 1 1-2.600-5.700" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20.500 2.500v6.300h-6.300z"/>',
 home:'<path d="M12 2.800 2.500 11h2.700v9.500h5v-6h3.600v6h5V11h2.700z"/>',
 book:'<path fill-rule="evenodd" d="M4 4.500A2.500 2.500 0 0 1 6.500 2H20v16H6.800a1.300 1.300 0 0 0 0 2.600H20V22H6.500A2.500 2.500 0 0 1 4 19.500zM8 7v2.400h8V7z"/>',
 upgrade:'<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4.500L6.500 12H10v5.500h4V12h3.500z"/>',
 info:'<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.400 8v7.500h2.800V10zM12 5.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z"/>',
 flame:'<path d="M12.500 2c.500 3.500 5.500 5.800 5.500 11.500a6 6 0 0 1-12 0c0-2.300 1-4 2.300-5.300.200 1.800 1 2.800 2 3.300C9.800 8 10.500 4.500 12.500 2z"/>',
 launch:`<path d="M6 18 17.500 6.500M9.500 6h8.500v8.500" ${line}/>`,
 tag:'<path fill-rule="evenodd" d="M3 3h8.500l9.500 9.500-8.500 8.500L3 11.500zm4.500 2.800a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z"/>',
 target:'<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zm0 3.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
 flag:'<path d="M5 2h2.500v1.500H19l-2.500 4.500L19 12.500H7.500V22H5z"/>',
 touch:'<path fill-rule="evenodd" d="M8 1.500h8A2.500 2.500 0 0 1 18.500 4v16a2.500 2.500 0 0 1-2.500 2.500H8A2.500 2.500 0 0 1 5.500 20V4A2.500 2.500 0 0 1 8 1.500zM8 5v12.500h8V5zm4 13.600a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z"/>'
}
export type IconName=keyof typeof shapes
/** Inline SVG for one icon. It takes the surrounding text colour and scales with font size. */
export const icon=(name:IconName,cls='')=>`<svg class="ic${cls?' '+cls:''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${shapes[name]}</svg>`
/** Three hearts for a scoreboard chip: the ones still held are solid, the lost ones hollow out. */
export const hearts=(lives:number,of=3)=>'<span class="hearts">'+Array.from({length:of},(_,i)=>icon('heart',i<lives?'':'lost')).join('')+'</span>'
/** A labelled rating bar, 0 to 1. */
export const stat=(label:string,value:number)=>`<div class="stat"><span>${label}</span><div class="bar"><i style="width:${Math.round(Math.max(0,Math.min(1,value))*100)}%"></i></div></div>`
