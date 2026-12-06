const viewer = document.querySelector('.screenshot-viewer');
const preview = viewer.querySelector('img');
const caption = viewer.querySelector('figcaption');
const count = viewer.querySelector('.screenshot-count');
const links = [...document.querySelectorAll('.feature-shot a')];
let current = 0;

function showScreenshot(index) {
  current = (index + links.length) % links.length;
  const link = links[current];
  preview.src = link.href;
  preview.alt = link.querySelector('img').alt;
  caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
  count.textContent = `${current + 1} of ${links.length}`;
}

for (const [index, link] of links.entries()) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    showScreenshot(index);
    viewer.showModal();
  });
}

for (const button of viewer.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => showScreenshot(current + Number(button.dataset.step)));
}

viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showScreenshot(current + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});
