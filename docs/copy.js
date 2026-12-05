document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-copy]');
 if(!button)return;
 const status=document.getElementById('copy-status');
 try{
  await navigator.clipboard.writeText(document.getElementById(button.dataset.copy).textContent);
  status.textContent='دستورات کپی شدند.';
 }catch{
  status.textContent='کپی خودکار ممکن نبود. متن دستور را انتخاب و کپی کنید.';
 }
});
