// Theme + menu. External file: no inline scripts, CSP script-src 'self' compatible.
(function(){document.documentElement.classList.add('js');
try{var t=localStorage.getItem('jcamd-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}
document.addEventListener('DOMContentLoaded',function(){
 var btn=document.querySelector('.theme-btn');
 function sync(){var dark=document.documentElement.dataset.theme==='dark'||(!document.documentElement.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);
  btn.setAttribute('aria-pressed',String(dark));btn.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');}
 sync();
 btn.addEventListener('click',function(){var dark=btn.getAttribute('aria-pressed')==='true';
  document.documentElement.dataset.theme=dark?'light':'dark';
  try{localStorage.setItem('jcamd-theme',document.documentElement.dataset.theme);}catch(e){} sync();});
 var menu=document.querySelector('.menu-btn'),nav=document.getElementById('nav');
 function setMenu(open){nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu');}
 menu.addEventListener('click',function(){setMenu(!nav.classList.contains('open'));});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus();}});
});})();
