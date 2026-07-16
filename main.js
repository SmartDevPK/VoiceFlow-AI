const demoModal = document.getElementById('demoModal');
document.getElementById('watchDemo')?.addEventListener('click', () => demoModal.showModal());
document.querySelector('.dialog-close')?.addEventListener('click', () => demoModal.close());
demoModal?.addEventListener('click', (event) => { if (event.target === demoModal) demoModal.close(); });
document.querySelector('.cookie-close')?.addEventListener('click', () => document.getElementById('cookie').remove());
document.querySelector('.accept')?.addEventListener('click', () => document.getElementById('cookie').remove());
document.querySelector('.reject')?.addEventListener('click', () => document.getElementById('cookie').remove());
