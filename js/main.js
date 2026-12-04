(function(){var t=document.querySelector(".tg"),n=document.getElementById("nv");if(t)t.addEventListener("click",function(){var o=n.classList.toggle("open");t.setAttribute("aria-expanded",o)});
function ev(e){try{if(window.gtag)gtag("event",e)}catch(x){}}
document.addEventListener("click",function(e){var a=e.target.closest("[data-track]");if(a)ev(a.getAttribute("data-track"))});
if(document.querySelector("[data-conversion=form_submit]"))ev("generate_lead");})();